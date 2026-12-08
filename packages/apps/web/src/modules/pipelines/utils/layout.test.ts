import { crossingsOf } from '@/modules/pipelines/utils/crossings';
import { COMPACT, Fixture, LARGE } from '@/modules/pipelines/utils/fixtures';
import { Arrangement, arrange } from '@/modules/pipelines/utils/layout';
import { Link, NODE_HEIGHT, NODE_WIDTH, Point, Slot, route, slotPosition } from '@/modules/pipelines/utils/routing';
import { describe, expect, test } from 'vitest';

const INSET = 1;

const membersOf = (fixture: Fixture) => fixture.agents.map(([name, lane, row]) => ({ id: name, lane, row }));

const linksOf = (fixture: Fixture, count = fixture.pairs.length): Link[] => fixture.pairs.slice(0, count).map(([from, to]) => ({ id: `${from}~${to}`, from, to }));

const storedSlots = (fixture: Fixture): Map<string, Slot> => new Map(fixture.agents.map(([name, lane, row]) => [name, { lane, row }]));

const crossesCard = (from: Point, to: Point, slot: Slot): boolean => {
    const box = slotPosition(slot);
    const [left, right, top, bottom] = [box.x + INSET, box.x + NODE_WIDTH - INSET, box.y + INSET, box.y + NODE_HEIGHT - INSET];
    if(from.y === to.y) return from.y > top && from.y < bottom && Math.max(from.x, to.x) > left && Math.min(from.x, to.x) < right;

    return from.x > left && from.x < right && Math.max(from.y, to.y) > top && Math.min(from.y, to.y) < bottom;
};

const cardsCrossed = (links: Link[], slots: Map<string, Slot>): number => {
    let count = 0;
    for(const [id, points] of route(links, slots)){
        const link = links.find((entry) => entry.id === id);
        for(let index = 1; index < points.length; index++){
            for(const [agent, slot] of slots){
                if(agent !== link?.from && agent !== link?.to && crossesCard(points[index - 1], points[index], slot)) count++;
            }
        }
    }

    return count;
};

const crossingsFor = (links: Link[], slots: Map<string, Slot>): number => crossingsOf([...route(links, slots).values()]);

describe.each([['large', LARGE], ['compact', COMPACT]])('the %s fleet', (_, fixture) => {
    const links = linksOf(fixture);
    const arranged = arrange(membersOf(fixture), links, fixture.orchestrator);

    test('crosses at most half the lines the stored order did', () => {
        expect(crossingsFor(links, arranged.slots)).toBeLessThanOrEqual(crossingsFor(links, storedSlots(fixture)) / 2);
    });

    test('keeps every line off the cards it does not connect', () => {
        expect(cardsCrossed(links, arranged.slots)).toBe(0);
    });

    test('puts every agent on its own slot', () => {
        const keys = [...arranged.slots.values()].map((slot) => `${slot.lane}.${slot.row}`);

        expect(arranged.slots.size).toBe(fixture.agents.length);
        expect(new Set(keys).size).toBe(keys.length);
    });

    test('puts the orchestrator in the middle column with agents on both sides of it', () => {
        const columns = arranged.order.length;
        const hub = arranged.slots.get(fixture.orchestrator)?.lane ?? -1;
        const lanes = [...arranged.slots.values()].map((slot) => slot.lane);

        expect([Math.floor((columns - 1) / 2), Math.ceil((columns - 1) / 2)]).toContain(hub);
        expect(lanes.some((lane) => lane < hub)).toBe(true);
        expect(lanes.some((lane) => lane > hub)).toBe(true);
    });

    test('starts at the top row', () => {
        expect(Math.min(...[...arranged.slots.values()].map((slot) => slot.row))).toBe(0);
    });

    test('lists each used column once', () => {
        const used = [...new Set(fixture.agents.map(([, lane]) => lane))];

        expect([...arranged.order].sort()).toEqual(used.sort());
    });

    test('gives the same answer for the same input', () => {
        const again = arrange(membersOf(fixture), links, fixture.orchestrator);

        expect([...again.slots]).toEqual([...arranged.slots]);
        expect(again.order).toEqual(arranged.order);
    });
});

describe('growing a fleet', () => {
    const grow = (fixture: Fixture): { steps: Arrangement[]; moved: number[] } => {
        const steps: Arrangement[] = [];
        const moved: number[] = [];
        for(let count = Math.ceil(fixture.pairs.length / 2); count <= fixture.pairs.length; count++){
            const previous = steps.at(-1) ?? null;
            const next = arrange(membersOf(fixture), linksOf(fixture, count), fixture.orchestrator, previous);
            if(previous !== null) moved.push([...next.slots].filter(([id, slot]) => previous.slots.get(id)?.lane !== slot.lane || previous.slots.get(id)?.row !== slot.row).length);
            steps.push(next);
        }

        return { steps, moved };
    };

    test.each([['large', LARGE], ['compact', COMPACT]])('leaves most of the %s fleet where it was when a pair first talks', (_, fixture) => {
        const { moved } = grow(fixture);
        const still = moved.filter((count) => count <= 2).length;

        expect(still / moved.length).toBeGreaterThanOrEqual(0.5);
    });

    test.each([['large', LARGE], ['compact', COMPACT]])('ends no more tangled than a fresh layout of the %s fleet', (_, fixture) => {
        const { steps } = grow(fixture);
        const fresh = arrange(membersOf(fixture), linksOf(fixture), fixture.orchestrator);

        expect(crossingsFor(linksOf(fixture), steps.at(-1)?.slots ?? new Map())).toBeLessThanOrEqual(crossingsFor(linksOf(fixture), fresh.slots) + 3);
    });
});

describe('edge cases', () => {
    test('an empty fleet has nothing to place', () => {
        const arranged = arrange([], [], null);

        expect(arranged.slots.size).toBe(0);
        expect(arranged.order).toEqual([]);
    });

    test('a lone agent sits at the origin', () => {
        const arranged = arrange([{ id: 'one', lane: 0, row: 0 }], [], 'one');

        expect(arranged.slots.get('one')).toEqual({ lane: 0, row: 0 });
    });

    test('links to agents that are not in the fleet are ignored', () => {
        const members = [{ id: 'a', lane: 0, row: 0 }, { id: 'b', lane: 1, row: 0 }];
        const arranged = arrange(members, [{ id: 'a~b', from: 'a', to: 'b' }, { id: 'a~researcher', from: 'a', to: 'researcher' }], null);

        expect(arranged.slots.size).toBe(2);
    });

    test('an orchestrator among three columns takes the middle one wherever it started', () => {
        const members = [{ id: 'hub', lane: 0, row: 0 }, { id: 'x', lane: 1, row: 0 }, { id: 'y', lane: 2, row: 0 }];
        const arranged = arrange(members, [{ id: 'hub~x', from: 'hub', to: 'x' }, { id: 'hub~y', from: 'hub', to: 'y' }], 'hub');

        expect(arranged.slots.get('hub')?.lane).toBe(1);
    });

    test('a fleet with more columns than can be tried one by one still centres the orchestrator', () => {
        const members = Array.from({ length: 9 }, (_, lane) => [{ id: `n${lane}`, lane, row: 0 }, { id: `m${lane}`, lane, row: 1 }]).flat();
        const hub = members[0].id;
        const links = members.filter((member) => member.id !== hub).map((member) => ({ id: `${hub}~${member.id}`, from: hub, to: member.id }));
        const arranged = arrange(members, links, hub);

        expect(arranged.slots.size).toBe(members.length);
        expect(arranged.slots.get(hub)?.lane).toBe(4);
        expect([...arranged.order].sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    });

    test('a column nobody uses is dropped instead of leaving a gap', () => {
        const members = [{ id: 'a', lane: 0, row: 0 }, { id: 'b', lane: 3, row: 0 }];
        const arranged = arrange(members, [{ id: 'a~b', from: 'a', to: 'b' }], null);

        expect(arranged.slots.get('b')?.lane).toBe(1);
    });
});
