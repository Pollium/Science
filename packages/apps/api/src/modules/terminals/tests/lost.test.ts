import { clusterOf, signIn } from '@/modules/clusters/tests/support';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { closeLostTerminals } from '@/modules/terminals/services/endings';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { describe, expect, it } from 'vitest';

const RUN_PIPELINE = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8f01';
const SAMPLE_PIPELINE = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8f02';
const AGENT_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8f03';
const MINUTE_MS = 60_000;

describe('lost terminals', () => {
    const ctx = useApp();

    const terminalOf = async (labId: string, workspaceId: string, pipelineId: string, minutesAgo: number) => {
        const terminal = await Terminal.create({ labId, workspaceId, pipelineId, agentId: AGENT_ID, title: 'LAMMPS at 0.85 Tm', cwd: '/workspace', command: 'lmp -in slab.in', state: 'running', exitCode: null, startedAt: new Date(Date.now() - minutesAgo * MINUTE_MS) }).save();
        await TerminalLine.create({ terminalId: terminal.id, seq: 0, text: 'Step 140000', tone: 'plain' }).save();

        return terminal;
    };

    it('closes a running terminal of a fleet run that no command in this api is feeding', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, null);
        const workspace = await Workspace.create({ labId: ada.labId, pipelineId: RUN_PIPELINE, clusterId: cluster.id, image: 'science-workspace:dev', path: '/srv/science/run', editorUrl: '', cpuLimit: 8, memoryGb: 16, tools: [] }).save();
        const lost = await terminalOf(ada.labId, workspace.id, RUN_PIPELINE, 5);
        const starting = await terminalOf(ada.labId, workspace.id, RUN_PIPELINE, 0);
        const sample = await terminalOf(ada.labId, workspace.id, SAMPLE_PIPELINE, 5);

        await closeLostTerminals([RUN_PIPELINE], 0);
        const lines = await TerminalLine.find({ where: { terminalId: lost.id }, order: { seq: 'ASC' } });

        expect(await Terminal.findOneByOrFail({ id: lost.id })).toMatchObject({ state: 'failed', exitCode: null });
        expect(lines.map((line) => [line.seq, line.tone])).toEqual([[0, 'plain'], [1, 'warn']]);
        expect((await Terminal.findOneByOrFail({ id: starting.id })).state).toBe('running');
        expect((await Terminal.findOneByOrFail({ id: sample.id })).state).toBe('running');
    });
});
