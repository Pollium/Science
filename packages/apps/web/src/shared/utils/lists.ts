interface Identified{
    id: string;
}

type ListEnd = 'first' | 'last';

export const upsert = <T extends Identified>(list: T[], item: T, end: ListEnd): T[] => {
    if(list.some((entry) => entry.id === item.id)) return list.map((entry) => entry.id === item.id ? item : entry);

    return end === 'first' ? [item, ...list] : [...list, item];
};

export const inList = <T>(change: (list: T[]) => T[]) => (list: T[] | undefined): T[] | undefined => list === undefined ? undefined : change(list);
