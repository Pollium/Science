import { COMPACT, Fixture, LARGE } from '@/modules/pipelines/utils/fixtures';
import { edgesOf, laneNodesOf, placementOf } from '@/modules/pipelines/utils/graph';
import { LANE_WIDTH, NODE_WIDTH } from '@/modules/pipelines/utils/routing';
import { Agent, AgentMessage, AgentRole } from '@science/contracts/agents/domain';
import { describe, expect, test } from 'vitest';

const LANES = ['', 'Paper', 'Question', 'Plan', 'Critique', 'Literature', 'Runs'];
const LABEL_HEIGHT = 22;

const agentsOf = (fixture: Fixture): Agent[] => fixture.agents.map(([name, lane, row]) => ({
    id: name, pipelineId: 'p', role: name.toLowerCase().replace(/ \d+$/, '') as AgentRole, name, model: 'm', status: 'working', task: '', tokens: 0, lane, row
}));

const messagesOf = (fixture: Fixture): AgentMessage[] => fixture.pairs.map(([fromId, toId], index) => ({ id: `m${index}`, pipelineId: 'p', fromId, toId, kind: 'handoff', body: '', at: '' }));

describe.each([['large', LARGE], ['compact', COMPACT]])('the %s fleet graph', (_, fixture) => {
    const [agents, messages] = [agentsOf(fixture), messagesOf(fixture)];
    const placement = placementOf(agents, messages, LANES, null);
    const labels = laneNodesOf(placement.lanes, placement.top);
    const edges = edgesOf(agents, messages, placement.slots, null);

    test('keeps every line clear of the column labels', () => {
        for(const label of labels){
            for(const edge of edges){
                const points = edge.data?.points ?? [];
                for(let index = 1; index < points.length; index++){
                    const [first, second] = [points[index - 1], points[index]];
                    const [left, right] = [label.position.x, label.position.x + NODE_WIDTH];
                    const [top, bottom] = [label.position.y, label.position.y + LABEL_HEIGHT];
                    const isFlat = first.y === second.y;
                    const hits = isFlat
                        ? first.y > top && first.y < bottom && Math.max(first.x, second.x) > left && Math.min(first.x, second.x) < right
                        : first.x > left && first.x < right && Math.max(first.y, second.y) > top && Math.min(first.y, second.y) < bottom;
                    expect(hits, `${edge.id} over ${label.data.label}`).toBe(false);
                }
            }
        }
    });

    test('names a column for every agent in the order the agents sit', () => {
        const columns = new Set([...placement.slots.values()].map((slot) => slot.lane));

        expect(placement.lanes.length).toBe(columns.size);
        expect(labels.every((label) => label.position.x % LANE_WIDTH === 0)).toBe(true);
    });

    test('draws one line for each pair that talked', () => {
        expect(edges.length).toBe(fixture.pairs.length);
    });
});
