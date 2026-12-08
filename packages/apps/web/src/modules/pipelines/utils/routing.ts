export interface Slot{
    lane: number;
    row: number;
}

export interface Point{
    x: number;
    y: number;
}

export interface Link{
    id: string;
    from: string;
    to: string;
}

interface Placed{
    id: string;
    from: Slot;
    to: Slot;
    gap: number;
    isReversed: boolean;
    isInward: boolean;
}

interface Port{
    id: string;
    group: string;
    slot: Slot;
    order: number;
}

interface Vertical{
    id: string;
    corridor: string;
    lefts: number[];
    rights: number[];
    low: number;
    high: number;
    order: number;
}

export type Hang = 'up' | 'down' | 'center';

interface Horizontal{
    id: string;
    corridor: string;
    hang: Hang;
    first: number;
    last: number;
    isFromAbove: boolean;
    isToBelow: boolean;
    order: number;
}

export const NODE_WIDTH = 188;
export const NODE_HEIGHT = 92;
const LANE_GAP = 84;
export const ROW_GAP = 36;
export const LANE_WIDTH = NODE_WIDTH + LANE_GAP;
export const ROW_HEIGHT = NODE_HEIGHT + ROW_GAP;
const TRACK = 8;
const CORNER = 7;
const TOUCH = 0.5;
const REORDER_PASSES = 8;
const MARGIN = 10;

const leftOf = (slot: Slot): number => slot.lane * LANE_WIDTH;
const rightOf = (slot: Slot): number => leftOf(slot) + NODE_WIDTH;
const topOf = (slot: Slot): number => slot.row * ROW_HEIGHT;
const middleOf = (slot: Slot): number => topOf(slot) + NODE_HEIGHT / 2;
const corridorX = (lane: number): number => (lane + 1) * LANE_WIDTH - LANE_GAP / 2;
const gapY = (boundary: number): number => boundary * ROW_HEIGHT - ROW_GAP / 2;
const isSpanning = (placed: Placed): boolean => placed.to.lane - placed.from.lane > 1;

export const slotPosition = (slot: Slot): Point => ({ x: leftOf(slot), y: topOf(slot) });

const nearestGap = (from: Slot, to: Slot, rows: number): number => {
    const target = (middleOf(from) + middleOf(to)) / 2;
    const boundaries = Array.from({ length: rows + 1 }, (_, boundary) => boundary);

    return boundaries.reduce((best, boundary) => Math.abs(gapY(boundary) - target) < Math.abs(gapY(best) - target) ? boundary : best, 0);
};

const place = (links: Link[], slots: Map<string, Slot>): Placed[] => {
    const rows = Math.max(...[...slots.values()].map((slot) => slot.row)) + 1;
    const lastLane = Math.max(...[...slots.values()].map((slot) => slot.lane));
    const placed: Placed[] = [];
    for(const link of links){
        const first = slots.get(link.from);
        const second = slots.get(link.to);
        if(first === undefined || second === undefined) continue;
        const isBackward = first.lane > second.lane || (first.lane === second.lane && first.row > second.row);
        const [from, to] = isBackward ? [second, first] : [first, second];
        placed.push({ id: link.id, from, to, gap: nearestGap(from, to, rows), isReversed: isBackward, isInward: from.lane === to.lane && from.lane === lastLane && lastLane > 0 });
    }

    return placed;
};

const startSide = (placed: Placed): string => placed.isInward ? 'left' : 'right';

const endSide = (placed: Placed): string => placed.from.lane === placed.to.lane ? startSide(placed) : 'left';

const sameLaneCorridor = (placed: Placed): number => placed.isInward ? placed.from.lane - 1 : placed.from.lane;

const turnOf = (placed: Placed, other: Slot): number => isSpanning(placed) ? gapY(placed.gap) : middleOf(other);

const portsOf = (placed: Placed): Port[] => [
    { id: `${placed.id}:start`, group: `${placed.from.lane}.${placed.from.row}:${startSide(placed)}`, slot: placed.from, order: turnOf(placed, placed.to) + middleOf(placed.to) * 1e-4 },
    { id: `${placed.id}:end`, group: `${placed.to.lane}.${placed.to.row}:${endSide(placed)}`, slot: placed.to, order: turnOf(placed, placed.from) + middleOf(placed.from) * 1e-4 }
];

const portSpacing = (count: number): number => NODE_HEIGHT / (count + 1);

const verticalOf = (id: string, corridor: string, lefts: number[], rights: number[]): Vertical => {
    const all = [...lefts, ...rights];
    const [low, high] = [Math.min(...all), Math.max(...all)];

    return { id, corridor, lefts, rights, low, high, order: low };
};

const verticalsOf = (placed: Placed, portY: (id: string) => number): Vertical[] => {
    const startY = portY(`${placed.id}:start`);
    const endY = portY(`${placed.id}:end`);
    if(!isSpanning(placed)){
        const startAttach = placed.isInward ? 'rights' : 'lefts';
        const endAttach = placed.from.lane === placed.to.lane ? startAttach : 'rights';
        const sides: Record<string, number[]> = { lefts: [], rights: [] };
        sides[startAttach].push(startY);
        sides[endAttach].push(endY);

        return [verticalOf(`${placed.id}:0`, `v${sameLaneCorridor(placed)}`, sides.lefts, sides.rights)];
    }
    const gap = gapY(placed.gap);

    return [
        verticalOf(`${placed.id}:0`, `v${placed.from.lane}`, [startY], [gap]),
        verticalOf(`${placed.id}:2`, `v${placed.to.lane - 1}`, [gap], [endY])
    ];
};

const hangOf = (gap: number, rows: number): Hang => {
    if(gap === 0) return 'up';

    return gap === rows ? 'down' : 'center';
};

const horizontalsOf = (placed: Placed, portY: (id: string) => number, rows: number): Horizontal[] => {
    if(!isSpanning(placed)) return [];
    const gap = gapY(placed.gap);

    return [{ id: `${placed.id}:1`, corridor: `h${placed.gap}`, hang: hangOf(placed.gap, rows), first: placed.from.lane, last: placed.to.lane - 1, isFromAbove: portY(`${placed.id}:start`) < gap, isToBelow: portY(`${placed.id}:end`) > gap, order: placed.from.lane }];
};

const countInside = (values: number[], low: number, high: number): number => {
    let count = 0;
    for(const value of values){
        if(value > low + TOUCH && value < high - TOUCH) count++;
    }

    return count;
};

const verticalCost = (left: Vertical, right: Vertical): number => countInside(left.rights, right.low, right.high) + countInside(right.lefts, left.low, left.high);

const reach = (corridor: number, first: number, last: number): number => {
    if(corridor === first || corridor === last) return 0.5;

    return corridor > first && corridor < last ? 1 : 0;
};

const horizontalCost = (above: Horizontal, below: Horizontal): number => {
    const belowStart = below.isFromAbove ? reach(below.first, above.first, above.last) : 0;
    const aboveStart = above.isFromAbove ? 0 : reach(above.first, below.first, below.last);
    const aboveEnd = above.isToBelow ? reach(above.last, below.first, below.last) : 0;
    const belowEnd = below.isToBelow ? 0 : reach(below.last, above.first, above.last);

    return belowStart + aboveStart + aboveEnd + belowEnd;
};

const reordered = <T extends { order: number }>(members: T[], costOf: (first: T, second: T) => number): T[] => {
    const items = [...members].sort((left, right) => left.order - right.order);
    const count = items.length;
    const before = items.map((first) => items.map((second) => first === second ? 0 : costOf(first, second)));
    let ordered = items.map((_, index) => index);
    for(let pass = 0; pass < REORDER_PASSES; pass++){
        let isBetter = false;
        for(let item = 0; item < count; item++){
            const others = ordered.filter((other) => other !== item);
            const current = ordered.indexOf(item);
            let bestPosition = current;
            let bestCost = Infinity;
            for(let position = 0; position <= others.length; position++){
                let cost = 0;
                for(let index = 0; index < others.length; index++) cost += index < position ? before[others[index]][item] : before[item][others[index]];
                if(cost < bestCost - 1e-9 || (Math.abs(cost - bestCost) <= 1e-9 && position === current)){
                    bestCost = cost;
                    bestPosition = position;
                }
            }
            if(bestPosition === current) continue;
            others.splice(bestPosition, 0, item);
            ordered = others;
            isBetter = true;
        }
        if(!isBetter) break;
    }

    return ordered.map((index) => items[index]);
};

const sharesOf = <T extends { id: string; order: number }>(items: T[], groupOf: (item: T) => string, costOf?: (first: T, second: T) => number, roomOf?: (item: T) => number, hangOf?: (item: T) => Hang): Map<string, number> => {
    const groups = new Map<string, T[]>();
    for(const item of items){
        const group = groupOf(item);
        const members = groups.get(group);
        if(members === undefined) groups.set(group, [item]);
        else members.push(item);
    }
    const shares = new Map<string, number>();
    for(const members of groups.values()){
        const sorted = costOf === undefined ? [...members].sort((left, right) => left.order - right.order) : reordered(members, costOf);
        const fit = roomOf === undefined || sorted.length < 2 ? 1 : Math.min(1, roomOf(sorted[0]) / ((sorted.length - 1) * TRACK));
        const hang = hangOf === undefined ? 'center' : hangOf(sorted[0]);
        const origin = hang === 'up' ? sorted.length - 1 : hang === 'down' ? 0 : (sorted.length - 1) / 2;
        sorted.forEach((member, position) => shares.set(member.id, (position - origin) * fit));
    }

    return shares;
};

const pathOf = (placed: Placed, portY: (id: string) => number, track: (id: string) => number): Point[] => {
    const startY = portY(`${placed.id}:start`);
    const endY = portY(`${placed.id}:end`);
    const startX = placed.isInward ? leftOf(placed.from) : rightOf(placed.from);
    const endX = endSide(placed) === 'right' ? rightOf(placed.to) : leftOf(placed.to);
    const firstX = corridorX(sameLaneCorridor(placed)) + track(`${placed.id}:0`);
    if(!isSpanning(placed)){
        return [{ x: startX, y: startY }, { x: firstX, y: startY }, { x: firstX, y: endY }, { x: endX, y: endY }];
    }
    const y = gapY(placed.gap) + track(`${placed.id}:1`);
    const lastX = corridorX(placed.to.lane - 1) + track(`${placed.id}:2`);

    return [{ x: rightOf(placed.from), y: startY }, { x: firstX, y: startY }, { x: firstX, y }, { x: lastX, y }, { x: lastX, y: endY }, { x: endX, y: endY }];
};

export const route = (links: Link[], slots: Map<string, Slot>): Map<string, Point[]> => {
    const placed = place(links, slots);
    const ports = placed.flatMap(portsOf);
    const portShares = sharesOf(ports, (port) => port.group);
    const groupSizes = new Map<string, number>();
    for(const port of ports) groupSizes.set(port.group, (groupSizes.get(port.group) ?? 0) + 1);
    const portById = new Map(ports.map((port) => [port.id, port]));

    const portY = (id: string): number => {
        const port = portById.get(id);
        if(port === undefined) return 0;

        return middleOf(port.slot) + (portShares.get(id) ?? 0) * portSpacing(groupSizes.get(port.group) ?? 1);
    };
    const rows = Math.max(...[...slots.values()].map((slot) => slot.row)) + 1;
    const verticalShares = sharesOf(placed.flatMap((entry) => verticalsOf(entry, portY)), (vertical) => vertical.corridor, verticalCost, () => LANE_GAP - 2 * MARGIN);
    const horizontalShares = sharesOf(placed.flatMap((entry) => horizontalsOf(entry, portY, rows)), (horizontal) => horizontal.corridor, horizontalCost, (horizontal) => horizontal.hang === 'center' ? ROW_GAP - 2 * MARGIN : Infinity, (horizontal) => horizontal.hang);
    const track = (id: string): number => (verticalShares.get(id) ?? horizontalShares.get(id) ?? 0) * TRACK;

    return new Map(placed.map((entry) => {
        const points = pathOf(entry, portY, track);

        return [entry.id, entry.isReversed ? points.reverse() : points];
    }));
};

const unit = (value: number): number => Math.sign(value);

export const roundedPath = (points: Point[]): string => {
    const commands = [`M ${points[0].x} ${points[0].y}`];
    for(let index = 1; index < points.length - 1; index++){
        const [previous, point, next] = [points[index - 1], points[index], points[index + 1]];
        const radius = Math.min(CORNER, Math.hypot(point.x - previous.x, point.y - previous.y) / 2, Math.hypot(next.x - point.x, next.y - point.y) / 2);
        commands.push(`L ${point.x + unit(previous.x - point.x) * radius} ${point.y + unit(previous.y - point.y) * radius}`);
        commands.push(`Q ${point.x} ${point.y} ${point.x + unit(next.x - point.x) * radius} ${point.y + unit(next.y - point.y) * radius}`);
    }
    const last = points[points.length - 1];
    commands.push(`L ${last.x} ${last.y}`);

    return commands.join(' ');
};
