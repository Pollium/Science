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

interface Segment{
    id: string;
    corridor: string;
    order: number;
}

export const NODE_WIDTH = 188;
export const NODE_HEIGHT = 92;
const LANE_GAP = 84;
const ROW_GAP = 36;
export const LANE_WIDTH = NODE_WIDTH + LANE_GAP;
export const ROW_HEIGHT = NODE_HEIGHT + ROW_GAP;
const TRACK = 8;
const CORNER = 7;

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

const sharesOf = <T extends { id: string; order: number }>(items: T[], groupOf: (item: T) => string): Map<string, number> => {
    const groups = new Map<string, T[]>();
    for(const item of items) groups.set(groupOf(item), [...(groups.get(groupOf(item)) ?? []), item]);
    const shares = new Map<string, number>();
    for(const members of groups.values()){
        const sorted = [...members].sort((left, right) => left.order - right.order);
        sorted.forEach((member, position) => shares.set(member.id, (position - (sorted.length - 1) / 2)));
    }

    return shares;
};

const startSide = (placed: Placed): string => placed.isInward ? 'left' : 'right';

const endSide = (placed: Placed): string => placed.from.lane === placed.to.lane ? startSide(placed) : 'left';

const sameLaneCorridor = (placed: Placed): number => placed.isInward ? placed.from.lane - 1 : placed.from.lane;

const portsOf = (placed: Placed): Port[] => [
    { id: `${placed.id}:start`, group: `${placed.from.lane}.${placed.from.row}:${startSide(placed)}`, slot: placed.from, order: middleOf(placed.to) },
    { id: `${placed.id}:end`, group: `${placed.to.lane}.${placed.to.row}:${endSide(placed)}`, slot: placed.to, order: middleOf(placed.from) }
];

const segmentsOf = (placed: Placed): Segment[] => {
    const top = Math.min(middleOf(placed.from), middleOf(placed.to));
    if(!isSpanning(placed)) return [{ id: `${placed.id}:0`, corridor: `v${sameLaneCorridor(placed)}`, order: top }];

    return [
        { id: `${placed.id}:0`, corridor: `v${placed.from.lane}`, order: top },
        { id: `${placed.id}:1`, corridor: `h${placed.gap}`, order: placed.from.lane },
        { id: `${placed.id}:2`, corridor: `v${placed.to.lane - 1}`, order: top }
    ];
};

const portSpacing = (count: number): number => NODE_HEIGHT / (count + 1);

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
    const segments = placed.flatMap(segmentsOf);
    const portShares = sharesOf(ports, (port) => port.group);
    const trackShares = sharesOf(segments, (segment) => segment.corridor);
    const groupSizes = new Map<string, number>();
    for(const port of ports) groupSizes.set(port.group, (groupSizes.get(port.group) ?? 0) + 1);
    const portById = new Map(ports.map((port) => [port.id, port]));

    const portY = (id: string): number => {
        const port = portById.get(id);
        if(port === undefined) return 0;

        return middleOf(port.slot) + (portShares.get(id) ?? 0) * portSpacing(groupSizes.get(port.group) ?? 1);
    };
    const track = (id: string): number => (trackShares.get(id) ?? 0) * TRACK;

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
