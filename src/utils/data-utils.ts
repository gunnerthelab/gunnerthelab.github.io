import { type CollectionEntry } from 'astro:content';

export function sortItemsByDateDesc(itemA: CollectionEntry<'stories'>, itemB: CollectionEntry<'stories'>) {
    return new Date(itemB.data.publishDate).getTime() - new Date(itemA.data.publishDate).getTime();
}

// Release order (the order stories came out). Falls back to the old number fields.
export function sortStoriesByOrder(itemA: CollectionEntry<'stories'>, itemB: CollectionEntry<'stories'>) {
    const a = itemA.data.releaseOrder ?? itemA.data.order ?? itemA.data.storyNumber;
    const b = itemB.data.releaseOrder ?? itemB.data.order ?? itemB.data.storyNumber;
    return a - b;
}

// In-world chronological order ("read in order"). Stories without a timeframe sort to the
// end, then fall back to authoring order (storyNumber) so ties stay stable.
export function sortStoriesByTimeframe(itemA: CollectionEntry<'stories'>, itemB: CollectionEntry<'stories'>) {
    // Preferred: the explicit timeline position.
    const ta = itemA.data.timelineOrder;
    const tb = itemB.data.timelineOrder;
    if (ta !== undefined && tb !== undefined) return ta - tb;
    const a = itemA.data.timeframe ?? '9999';
    const b = itemB.data.timeframe ?? '9999';
    if (a !== b) return a.localeCompare(b);
    return itemA.data.storyNumber - itemB.data.storyNumber;
}

const MONTH_NAMES = [
    '', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

// Turn a "YYYY" or "YYYY-MM" timeframe anchor into a readable label, e.g. "July 2018".
export function formatTimeframe(timeframe?: string): string {
    if (!timeframe) return 'Undated';
    const [year, month] = timeframe.split('-');
    const monthName = month ? MONTH_NAMES[parseInt(month, 10)] : '';
    return monthName ? `${monthName} ${year}` : year;
}

export type EraGroup = {
    id: string;
    label: string;
    description: string;
    stories: CollectionEntry<'stories'>[];
};

const eraOrder = [
    'the-beginning',
    'east-texas',
    'big-moves',
    'virginia',
    'boys-and-family',
    'seasonal',
    'adventure',
    'heart'
];

const eraDescriptions: Record<string, string> = {
    'the-beginning': 'Phoenix & the Road East \u2014 Before the Lab',
    'east-texas': 'The Homestead Days \u2014 15 Acres',
    'big-moves': 'Road Trip / Transition Stories',
    'virginia': 'Current Setting \u2014 40 Acres',
    'boys-and-family': 'The Boys & Family Stories',
    'seasonal': 'Holiday Stories',
    'adventure': 'Adventure Stories',
    'heart': 'Heart Stories'
};

export function groupStoriesByEra(stories: CollectionEntry<'stories'>[]): EraGroup[] {
    const groups: Map<string, EraGroup> = new Map();

    for (const story of stories) {
        const era = story.data.era;
        if (!groups.has(era)) {
            groups.set(era, {
                id: era,
                label: story.data.eraLabel,
                description: eraDescriptions[era] ?? '',
                stories: []
            });
        }
        groups.get(era)!.stories.push(story);
    }

    // Sort stories within each group
    for (const group of groups.values()) {
        group.stories.sort(sortStoriesByOrder);
    }

    // Return groups in era display order
    return eraOrder
        .filter((era) => groups.has(era))
        .map((era) => groups.get(era)!);
}
