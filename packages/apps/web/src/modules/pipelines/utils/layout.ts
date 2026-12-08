import { crossingsOf, lengthOf } from '@/modules/pipelines/utils/crossings';
import { Link, Slot, route } from '@/modules/pipelines/utils/routing';

export interface Member{
    id: string;
    lane: number;
    row: number;
}

export interface Arrangement{
    slots: Map<string, Slot>;
    order: number[];
}

interface Scored{
    slots: Map<string, Slot>;
    cost: number;
}

const CROSSING_COST = 10_000;
const WORTH_MOVING = 2 * CROSSING_COST;
const SPARE_ROWS = 2;
const CANDIDATES = 2;
const SWEEPS = 12;
const CLIMBS = 10;
const MAX_PERMUTED = 7;

const permutations = (items: number[]): number[][] => items.length <= 1 ? [items] : items.flatMap((item, index) => permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));

const scoreOf = (links: Link[], slots: Map<string, Slot>): number => {
    const paths = [...route(links, slots).values()];

    return crossingsOf(paths) * CROSSING_COST + lengthOf(paths);
};

const spanOf = (links: Link[], laneOf: Map<string, number>, order: number[]): number => links.reduce((sum, link) => sum + Math.abs(order.indexOf(laneOf.get(link.from) ?? 0) - order.indexOf(laneOf.get(link.to) ?? 0)), 0);

const orderedLayers = (members: Member[], order: number[]): string[][] => order.map((lane) => members.filter((member) => member.lane === lane).sort((left, right) => left.row - right.row).map((member) => member.id));

const heightOf = (layers: string[][]): number => Math.max(...layers.map((layer) => layer.length));

const centered = (layers: string[][]): Map<string, number> => {
    const height = heightOf(layers);
    const positions = new Map<string, number>();
    for(const layer of layers) layer.forEach((id, index) => positions.set(id, index + (height - layer.length) / 2));

    return positions;
};

const settled = (layers: string[][], neighbors: Map<string, string[]>): string[][] => {
    let current = layers;
    for(let sweep = 0; sweep < SWEEPS; sweep++){
        const positions = centered(current);
        const next = current.map((layer) => {
            const keyOf = (id: string): number => {
                const near = neighbors.get(id) ?? [];

                return near.length === 0 ? positions.get(id) ?? 0 : near.reduce((sum, other) => sum + (positions.get(other) ?? 0), 0) / near.length;
            };

            return layer.map((id, index) => ({ id, key: keyOf(id), index })).sort((left, right) => left.key - right.key || left.index - right.index).map((entry) => entry.id);
        });
        if(next.every((layer, index) => layer.every((id, position) => id === current[index][position]))) break;
        current = next;
    }

    return current;
};

const slotsOf = (layers: string[][]): Map<string, Slot> => {
    const height = heightOf(layers);
    const slots = new Map<string, Slot>();
    layers.forEach((layer, lane) => layer.forEach((id, index) => slots.set(id, { lane, row: index + Math.floor((height - layer.length) / 2) })));

    return slots;
};

const climbed = (links: Link[], start: Map<string, Slot>, rows: number): Scored => {
    let slots = start;
    let cost = scoreOf(links, slots);
    for(let climb = 0; climb < CLIMBS; climb++){
        let isBetter = false;
        for(const [id, slot] of slots){
            const home = slots.get(id) ?? slot;
            for(let row = 0; row < rows; row++){
                if(row === home.row) continue;
                const occupant = [...slots].find(([, other]) => other.lane === home.lane && other.row === row)?.[0];
                const moved = new Map(slots);
                moved.set(id, { lane: home.lane, row });
                if(occupant !== undefined) moved.set(occupant, home);
                const movedCost = scoreOf(links, moved);
                if(movedCost >= cost) continue;
                slots = moved;
                cost = movedCost;
                isBetter = true;
                break;
            }
        }
        if(!isBetter) break;
    }

    return { slots, cost };
};

const trimmed = (slots: Map<string, Slot>): Map<string, Slot> => {
    const top = Math.min(...[...slots.values()].map((slot) => slot.row));

    return new Map([...slots].map(([id, slot]) => [id, { lane: slot.lane, row: slot.row - top }]));
};

const withinRows = (slots: Map<string, Slot>, rows: number): boolean => [...slots.values()].every((slot) => slot.row < rows);

const kept = (members: Member[], previous: Arrangement, laneIndex: Map<number, number>): Map<string, Slot> | null => {
    const slots = new Map<string, Slot>();
    const fresh: Member[] = [];
    for(const member of members){
        const before = previous.slots.get(member.id);
        const lane = laneIndex.get(member.lane);
        if(lane === undefined) return null;
        if(before !== undefined && previous.order[before.lane] === member.lane) slots.set(member.id, before);
        else fresh.push(member);
    }
    if(slots.size === 0) return null;
    for(const member of fresh){
        const lane = laneIndex.get(member.lane) ?? 0;
        const taken = new Set([...slots.values()].filter((slot) => slot.lane === lane).map((slot) => slot.row));
        let row = 0;
        while(taken.has(row)) row++;
        slots.set(member.id, { lane, row });
    }

    return slots;
};

export const arrange = (members: Member[], allLinks: Link[], first: number, previous: Arrangement | null = null): Arrangement => {
    if(members.length === 0) return { slots: new Map(), order: [] };
    const known = new Set(members.map((member) => member.id));
    const links = allLinks.filter((link) => known.has(link.from) && known.has(link.to));
    const used = [...new Set(members.map((member) => member.lane))].sort((left, right) => left - right);
    const pinned = used.includes(first) ? [first] : [];
    const rest = used.filter((lane) => !pinned.includes(lane));
    const identity = [...pinned, ...rest];
    const laneOf = new Map(members.map((member) => [member.id, member.lane]));
    const neighbors = new Map<string, string[]>();
    for(const link of links){
        neighbors.set(link.from, [...(neighbors.get(link.from) ?? []), link.to]);
        neighbors.set(link.to, [...(neighbors.get(link.to) ?? []), link.from]);
    }
    const orders = rest.length > MAX_PERMUTED ? [identity] : permutations(rest).map((order) => [...pinned, ...order]);
    const ranked = orders.map((order, index) => ({ order, index, span: spanOf(links, laneOf, order) })).sort((left, right) => left.span - right.span || left.index - right.index);
    const chosen = ranked.slice(0, CANDIDATES).map((entry) => entry.order);
    if(!chosen.some((order) => order.every((lane, index) => lane === identity[index]))) chosen.push(identity);
    const rows = heightOf(orderedLayers(members, identity)) + SPARE_ROWS;
    let best: { order: number[]; scored: Scored } | null = null;
    for(const order of chosen){
        const layers = settled(orderedLayers(members, order), neighbors);
        const scored = climbed(links, slotsOf(layers), rows);
        if(best === null || scored.cost < best.scored.cost) best = { order, scored };
    }
    const winner = best ?? { order: identity, scored: { slots: slotsOf(orderedLayers(members, identity)), cost: 0 } };
    if(previous !== null){
        const order = [...previous.order.filter((lane) => used.includes(lane)), ...used.filter((lane) => !previous.order.includes(lane))];
        const start = kept(members, previous, new Map(order.map((lane, index) => [lane, index])));
        if(start !== null && withinRows(start, rows + 1)){
            const held = climbed(links, start, rows + 1);
            if(held.cost <= winner.scored.cost + WORTH_MOVING) return { slots: trimmed(held.slots), order };
        }
    }

    return { slots: trimmed(winner.scored.slots), order: winner.order };
};
