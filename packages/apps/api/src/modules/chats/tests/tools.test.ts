import { labDirectory } from '@/modules/chats/services/lab-directory';
import LeadTools from '@/modules/chats/services/tools';
import { Llm, ToolCall } from '@/modules/gateways/services/llm';
import { Cluster } from '@science/contracts/clusters/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { useApp } from '@tests/app';
import { afterEach, describe, expect, it, vi } from 'vitest';

const LAB = '0190f3a2-0000-7000-8000-000000000001';
const AT = '2026-12-01T09:00:00.000Z';

const PIPELINE: Pipeline = {
    id: 'ptm-thermal',
    kind: 'frontier',
    title: 'Interfacial conductance in twisted bilayers',
    headline: '',
    question: 'How does the twist angle set the conductance?',
    area: 'Phonon transport in 2D materials.',
    status: 'running',
    stages: [{ id: 'survey', state: 'done' }, { id: 'run', state: 'active' }],
    templateId: 'arxiv',
    clusterId: 'c1',
    movingTo: null,
    gatewayId: 'g1',
    workspaceId: 'w1',
    seedIds: [],
    spend: { tokens: 1200, costUsd: 3.5, computeHours: 2 },
    lanes: [],
    limits: { spendUsd: null, gpuHours: null, tokens: null },
    checks: { question: true, everyFigure: false, draft: true },
    autopilot: false,
    project: null,
    createdAt: AT,
    updatedAt: AT
};

const CLUSTER: Cluster = {
    id: 'c1',
    name: 'Workstation',
    host: 'ws.lab',
    os: 'linux',
    osVersion: 'Ubuntu 24.04',
    status: 'online',
    cores: 32,
    memoryGb: 128,
    diskGb: 2000,
    gpus: [{ model: 'RTX 6000', memoryGb: 48, count: 2 }],
    runtime: 'Docker 27',
    load: 0.25,
    memoryUsedGb: 40,
    swapGb: 8,
    swapUsedGb: 0,
    diskUsedGb: 600,
    workloads: [{ workspaceId: 'w1', pipelineId: 'p1', title: 'Stacking faults near melting', kind: 'frontier', stage: 'run', status: 'running', cpuLimit: 16, memoryGb: 64, memoryUsedGb: 31, activity: null, startedAt: AT }],
    connectedAt: AT,
    lastSeenAt: AT
};

const call = (name: string, args: object = {}): ToolCall => ({ id: 'call', type: 'function', function: { name, arguments: JSON.stringify(args) } });

const tools = () => new LeadTools(LAB, new Llm({ baseUrl: 'http://gateway.test', key: 'test-key' }));

describe('the lead tools', () => {
    useApp();
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('says plainly that there are no pipelines or machines yet', async () => {
        expect((await tools().run(call('pipelines_list'))).content).toBe('The researcher has no pipelines yet.');
        expect((await tools().run(call('clusters_list'))).content).toBe('The researcher has not connected a machine yet.');
        expect(await tools().run(call('pipeline_read', { id: 'ptm-thermal' }))).toEqual({ content: 'No pipeline has that id. Call pipelines_list for the ids.', sources: [], isDone: false });
    });

    it('describes the lab through the directory, in the words the console uses', async () => {
        const pipelines = vi.spyOn(labDirectory, 'pipelines').mockResolvedValue([PIPELINE]);
        vi.spyOn(labDirectory, 'clusters').mockResolvedValue([CLUSTER]);
        vi.spyOn(labDirectory, 'pipeline').mockResolvedValue({ pipeline: PIPELINE, agents: [], tasks: [], reviews: [] });

        expect((await tools().run(call('pipelines_list'))).content).toContain('id ptm-thermal\nFrontier research, running, at experiments\nInterfacial conductance in twisted bilayers');
        expect((await tools().run(call('clusters_list'))).content).toBe('Workstation (ws.lab), online, Ubuntu 24.04, Docker 27\n32 cores, 128 GB memory, 2000 GB disk, load 25%\n2 × RTX 6000 with 48 GB\nRuns 1 workspaces');
        expect((await tools().run(call('pipeline_read', { id: 'ptm-thermal' }))).content).toContain('Spent 1200 tokens, 3.5 dollars and 2 compute hours so far.');
        expect(await tools().activityOf(call('pipeline_read', { id: 'ptm-thermal' }))).toEqual([{ id: 'call', tool: 'pipeline_read', subject: PIPELINE.title, state: 'running', sources: [] }]);
        expect(pipelines).toHaveBeenCalledWith(LAB);
    });

    it('lists the template catalogue with its default', async () => {
        expect((await tools().run(call('templates_list'))).content).toMatch(/^arXiv preprint \(default\), for arXiv\./);
    });

    it('refuses a search without a query and a tool that does not exist', async () => {
        expect((await tools().run(call('literature_search', {}))).isDone).toBe(false);
        expect(await tools().run(call('pipelines_delete'))).toEqual({ content: 'There is no tool called pipelines_delete.', sources: [], isDone: false });
        expect(await tools().activityOf(call('pipelines_delete'))).toEqual([]);
    });
});
