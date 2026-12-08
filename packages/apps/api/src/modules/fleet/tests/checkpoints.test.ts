import AgentService from '@/modules/agents/services/agents';
import { runnerUrl } from '@/modules/clusters/tests/support';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import { commandRunner } from '@/modules/fleet/services/commands';
import { Asked, Script, connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import LiteratureService from '@/modules/literature/services/literature';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ReviewService from '@/modules/reviews/services/reviews';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { ReviewOutcome } from '@science/contracts/reviews/domain';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const CLOSEST = '10.1103/PhysRevLett.100.000001';
const TITLE = 'Approve the question before compute is spent';
const NOTE = 'Search ChemRxiv as well before you commit.';

const NOVELTY_WORK = [
    { calls: [
        { name: 'literature_search', args: { query: 'per-layer accuracy stacking fault classifier melting' } },
        { name: 'add_paper', args: { identifier: CLOSEST, title: 'Neighbour-averaged order parameters', authors: 'Lechner, Dellago', venue: 'J. Chem. Phys.', year: 2008, relation: 'closest', note: 'Recovers structure by averaging, which the question rules out.' } },
        { name: 'add_question', args: { headline: 'Can a classifier see a fault near melting?', text: 'Do classifiers keep the hcp layers of a fault distinguishable near melting?', verdict: 'open', evidence: 'No study scores a fault above 0.8 Tm.', sources: ['arXiv', 'Crossref'], coverage: 0.9, closest: [CLOSEST], unreadable: 1 } }
    ] },
    { calls: [{ name: 'ask_researcher', args: { kind: 'question', title: TITLE, summary: 'One of three candidates is open.', claims: [{ text: 'No study scores a fault near melting.', evidence: 'Three papers recorded', strength: 'strong' }], question: 1, figure: null } }] },
    { text: 'I will carry on from your decision.' }
];

const START_NOVELTY = { calls: [{ name: 'create_agent', args: { role: 'novelty', name: 'Novelty', lane: 'Question', brief: 'Check whether the gap is open.', start: true } }] };

const lastToolSaidTo = (asked: Asked[], agent: string): string => asked.filter((entry) => entry.agent === agent).at(-1)?.messages.findLast((message) => message.role === 'tool')?.content ?? '';
const lastSaidTo = (asked: Asked[], agent: string): string => asked.filter((entry) => entry.agent === agent).at(-1)?.messages.at(-1)?.content ?? '';

describe('checkpoints', () => {
    const ctx = useApp();
    let url = '';
    let ada: Signed;
    let runner: GatewayClient | null = null;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    afterEach(() => {
        runner?.close();
        vi.unstubAllGlobals();
    });

    const begin = async (script: Script, asksQuestion: boolean) => {
        const asked = scriptedGateway(script);
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline: Pipeline = await startPipeline(ada.labId, machine, { checks: { question: asksQuestion, everyFigure: false, draft: true } });

        expect(await drain()).toEqual([]);

        return { asked, drain, pipeline };
    };

    it.each<[ReviewOutcome, string, string]>([
        ['approved', '', `The researcher approved "${TITLE}". Carry on.`],
        ['changes', NOTE, `The researcher sent "${TITLE}" back with this note: ${NOTE}`],
        ['rejected', '', `The researcher rejected "${TITLE}". Stop that line of work`],
        ['delegated', '', `The researcher left "${TITLE}" to you. Decide, carry on, and tell the researcher`]
    ])('holds the agent on a question until the researcher decides, then hands it back when %s', async (state, note, told) => {
        const { asked, drain, pipeline } = await begin({ 'Orchestrator': [START_NOVELTY], 'Novelty': NOVELTY_WORK }, true);
        const [review] = await new ReviewService().listOf(ada.labId, pipeline.id);
        const [question] = await new LiteratureService().questionsOf(ada.labId, pipeline.id);
        const novelty = (await new AgentService().listOf(ada.labId, pipeline.id)).find((agent) => agent.name === 'Novelty');
        const asksBefore = asked.length;

        expect(review).toMatchObject({ kind: 'question', title: TITLE, state: 'waiting', agentId: novelty?.id, claims: [{ id: 'k1', text: 'No study scores a fault near melting.', evidence: 'Three papers recorded', strength: 'strong' }] });
        expect(question).toMatchObject({ isChosen: true, verdict: 'open', papersRead: 3, dossier: { searches: 1, sources: ['arXiv', 'Crossref', 'Brave web'], coverage: 0.9, unreadable: 1 } });
        expect(novelty?.status).toBe('waiting');
        expect((await AgentLoop.findOneByOrFail({ agentId: novelty?.id })).state).toBe('waiting');
        expect((await new PipelineService().read(ada.labId, pipeline.id)).status).toBe('waiting');
        expect(await drain()).toEqual([]);
        expect(asked.length).toBe(asksBefore);

        await new ReviewService().decide(ada.labId, pipeline.id, review.id, { state, note });

        expect(await drain()).toEqual([]);
        expect(lastSaidTo(asked, 'Novelty')).toContain(told);
        expect(lastSaidTo(asked, 'Orchestrator')).toContain(`Novelty asked the researcher "${TITLE}"`);
        expect((await AgentLoop.findOneByOrFail({ agentId: novelty?.id })).state).toBe('idle');
        expect((await new PipelineService().read(ada.labId, pipeline.id)).status).toBe('running');
    });

    it('sends the researcher one question at a time', async () => {
        const askAgain = { calls: [{ name: 'ask_researcher', args: { kind: 'question', title: 'Approve question 1?', summary: 'Novelty found it open.', claims: [], question: 1, figure: null } }] };
        const { asked, drain, pipeline } = await begin({ 'Orchestrator': [START_NOVELTY, { text: 'Waiting.' }, askAgain], 'Novelty': NOVELTY_WORK }, true);
        const orchestrator = (await new AgentService().listOf(ada.labId, pipeline.id))[0];
        await new AgentService().send(ada.labId, pipeline.id, { toId: orchestrator.id, body: 'Novelty filed a question.' });

        expect(await drain()).toEqual([]);
        expect((await new ReviewService().listOf(ada.labId, pipeline.id)).map((review) => review.title)).toEqual([TITLE]);
        expect(asked.filter((entry) => entry.agent === 'Orchestrator').at(-1)?.messages.findLast((message) => message.role === 'tool')?.content).toBe(`The researcher already has "${TITLE}" to decide, and only one question goes to them at a time. Their decision reaches whoever asked and the orchestrator, so carry on with other work or finish your turn.`);
    });

    it('chooses the question and carries on when the researcher asked not to be consulted', async () => {
        const { asked, pipeline } = await begin({ 'Orchestrator': [START_NOVELTY], 'Novelty': NOVELTY_WORK }, false);
        const [question] = await new LiteratureService().questionsOf(ada.labId, pipeline.id);

        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([]);
        expect(question.isChosen).toBe(true);
        expect(lastSaidTo(asked, 'Orchestrator')).toContain('The researcher asked not to be consulted before compute is spent on a question');
    });

    it('keeps the pipeline in gap until the researcher approves a question', async () => {
        const advance = { calls: [{ name: 'advance_stage', args: {} }] };
        const { asked, drain, pipeline } = await begin({ 'Orchestrator': [START_NOVELTY, { text: 'Waiting.' }, advance, { text: 'Still in gap.' }, advance], 'Novelty': NOVELTY_WORK }, true);
        await new PipelineService().advanceStage(pipeline.id);
        const [review] = await new ReviewService().listOf(ada.labId, pipeline.id);
        const orchestrator = (await new AgentService().listOf(ada.labId, pipeline.id))[0];
        await new AgentService().send(ada.labId, pipeline.id, { toId: orchestrator.id, body: 'Move on when you can.' });

        expect(await drain()).toEqual([]);
        expect(asked.filter((entry) => entry.agent === 'Orchestrator').at(-1)?.messages.at(-1)?.content).toBe(`The pipeline cannot leave gap until the researcher approves the question. They already have "${TITLE}" to decide, so wait for their decision rather than asking again.`);

        await new ReviewService().decide(ada.labId, pipeline.id, review.id, { state: 'approved', note: '' });

        expect(await drain()).toEqual([]);
        expect((await new PipelineService().read(ada.labId, pipeline.id)).stages.find((stage) => stage.state === 'active')?.id).toBe('plan');
    });
    it('keeps the pipeline in critique while ready_check finds the paper unfinished', async () => {
        const advance = { calls: [{ name: 'advance_stage', args: {} }] };
        const seam = vi.spyOn(commandRunner, 'runCommand').mockResolvedValue({ exitCode: 1, end: 'exit', tail: 'paper/main.tex:12: open flag for the authors: % FLAG rerun with the fixed build' });
        const { asked, drain, pipeline } = await begin({ 'Orchestrator': [START_NOVELTY, { text: 'Waiting.' }, advance] }, false);
        for(let step = 0; step < 5; step++) await new PipelineService().advanceStage(pipeline.id);
        const orchestrator = (await new AgentService().listOf(ada.labId, pipeline.id))[0];
        await new AgentService().send(ada.labId, pipeline.id, { toId: orchestrator.id, body: 'The critique is done.' });

        expect(await drain()).toEqual([]);
        expect(lastToolSaidTo(asked, 'Orchestrator')).toContain('The pipeline cannot leave critique while the paper still shows it is unfinished.');
        expect(lastToolSaidTo(asked, 'Orchestrator')).toContain('% FLAG rerun with the fixed build');
        expect(seam.mock.calls.map(([, call]) => call.title)).toContain('ready_check on the paper');
        expect((await new PipelineService().read(ada.labId, pipeline.id)).stages.find((stage) => stage.state === 'active')?.id).toBe('critique');
    });
});
