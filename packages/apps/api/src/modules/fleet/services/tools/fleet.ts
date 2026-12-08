import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import AgentNote from '@/modules/fleet/models/AgentNote';
import { deliver } from '@/modules/fleet/services/inbox';
import { finishRun } from '@/modules/fleet/services/finish';
import { gateOf } from '@/modules/fleet/services/gates';
import { releasePaperAgents } from '@/modules/fleet/services/paper-hold';
import { NO_PARAMETERS, Tool, ToolContext, toolOf } from '@/modules/fleet/services/tools/tool';
import { modelFor } from '@/modules/gateways/services/role-models';
import { pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import { AgentRole } from '@science/contracts/agents/domain';
import { StageId } from '@science/contracts/pipelines/domain';
import { ReviewKind } from '@science/contracts/reviews/domain';
import typia from 'typia';
import { In } from 'typeorm';

interface CreateArgs{
    role: Exclude<AgentRole, 'orchestrator'>;
    name: string;
    lane: string;
    brief: string;
    start: boolean;
}

interface FinishArgs{
    summary: string;
}

const CHECKPOINTS: Partial<Record<StageId, ReviewKind>> = { gap: 'question', review: 'paper' };

const agents = new AgentService();
const pipelines = new PipelineService();

const laneOf = async (pipelineId: string, name: string): Promise<number> => {
    const { lanes } = await pipelineModel(pipelineId);
    const known = lanes.findIndex((lane, index) => index > 0 && lane.toLowerCase() === name.trim().toLowerCase());
    if(known !== -1) return known;
    await pipelines.setLanes(pipelineId, [...lanes, name.trim()]);

    return lanes.length;
};

const centreOrchestrator = async (pipelineId: string) => {
    const fleet = await AgentModel.findBy({ pipelineId });
    const orchestrator = fleet.find((agent) => agent.role === 'orchestrator');
    const rows = fleet.filter((agent) => agent.role !== 'orchestrator').map((agent) => agent.row);
    const middle = Math.floor(Math.max(0, ...rows) / 2);
    if(orchestrator !== undefined && orchestrator.row !== middle) await agents.setPlace(orchestrator.id, { lane: orchestrator.lane, row: middle });
};

const introductionOf = (context: ToolContext, { role, name, lane, brief }: CreateArgs): string => `${context.agent.name} created you as ${name}, the ${role} of this pipeline, in the ${lane} lane. ${brief}`;

export const createAgent: Tool = toolOf<CreateArgs>({
    name: 'create_agent',
    description: 'Create an agent with a role, a unique name such as Surveyor 1 or Novelty, and the lane of the graph it belongs to, such as Literature, Question, Plan, Runs or Paper. The brief tells it in two or three sentences what it is for. With start true it begins at once; with start false it waits as a planned agent until a task or a message reaches it.',
    parameters: typia.llm.parameters<CreateArgs>(),
    validate: typia.createValidate<CreateArgs>(),
    run: async (context, args) => {
        const { pipeline, run } = context;
        if(await AgentModel.existsBy({ pipelineId: pipeline.id, name: args.name.trim() })) return `An agent is already called ${args.name}. Choose another name.`;
        const lane = await laneOf(pipeline.id, args.lane);
        const row = await AgentModel.countBy({ pipelineId: pipeline.id, lane });
        const agent = await agents.create(pipeline.id, { role: args.role, name: args.name.trim(), model: await modelFor(run.labId, args.role), status: 'planned', task: args.brief, lane, row });
        await AgentLoop.create({ agentId: agent.id, pipelineId: pipeline.id, state: 'idle', claimedBy: null, history: [], summary: '', steps: 0, searches: 0 }).save();
        if(args.start) await deliver(agent.id, introductionOf(context, args));
        else await AgentNote.create({ agentId: agent.id, text: introductionOf(context, args), isRead: false }).save();
        await centreOrchestrator(pipeline.id);

        return `Created ${agent.name} in the ${args.lane} lane${args.start ? ', and it has started' : ', planned until work reaches it'}.`;
    }
});

const unpassedCheckpoint = async (pipelineId: string, stage: StageId): Promise<ReviewKind | null> => {
    const kind = CHECKPOINTS[stage];
    if(kind === undefined) return null;
    const passed = await ReviewItemModel.existsBy({ pipelineId, kind, state: In(['approved', 'delegated']) });

    return passed ? null : kind;
};

const refusalOf = async (pipelineId: string, stage: StageId, kind: ReviewKind): Promise<string> => {
    const waiting = await ReviewItemModel.findOneBy({ pipelineId, kind, state: 'waiting' });
    const refusal = `The pipeline cannot leave ${stage} until the researcher approves the ${kind}.`;
    if(waiting === null) return `${refusal} Ask them with ask_researcher.`;

    return `${refusal} They already have "${waiting.title}" to decide, so wait for their decision rather than asking again.`;
};

const FINAL_STAGES: StageId[] = ['critique', 'review'];

const isAsked = (checks: { question: boolean; draft: boolean }, kind: ReviewKind): boolean => kind === 'question' ? checks.question : checks.draft;

export const advanceStage: Tool = toolOf<object>({
    name: 'advance_stage',
    description: 'Move the pipeline to its next stage once the current stage\'s work is done. The stages are survey, gap, plan, run, write, critique and review, and leaving review completes the pipeline.',
    parameters: NO_PARAMETERS,
    validate: typia.createValidate<object>(),
    run: async (context) => {
        const { pipeline } = context;
        const current = await pipelineModel(pipeline.id);
        if(current.stage === 'complete') return 'The pipeline is already complete.';
        const checkpoint = await unpassedCheckpoint(pipeline.id, current.stage);
        if(checkpoint !== null && isAsked(current.checks, checkpoint)) return refusalOf(pipeline.id, current.stage, checkpoint);
        if(FINAL_STAGES.includes(current.stage)){
            const unfinished = await gateOf(context);
            if(unfinished !== null) return `The pipeline cannot leave ${current.stage} while the paper still shows it is unfinished. Give each problem below to the agent it belongs to, as tasks, and advance once every check passes.\n\n${unfinished}`;
        }
        const advanced = await pipelines.advanceStage(pipeline.id);
        const active = advanced.stages.find((stage) => stage.state === 'active');
        if(active?.id === 'write') await releasePaperAgents(pipeline.id);
        if(active !== undefined) return `The pipeline moved to ${active.id}.`;
        await finishRun(pipeline.id);

        return { content: 'The pipeline is complete.', stop: 'finish' };
    }
});

export const finish: Tool = toolOf<FinishArgs>({
    name: 'finish',
    description: 'Say you have finished your part of the pipeline, with a summary of one or two sentences of what you did. The orchestrator hears about it, and you are woken again if someone writes to you.',
    parameters: typia.llm.parameters<FinishArgs>(),
    validate: typia.createValidate<FinishArgs>(),
    run: async ({ pipeline, agent }, { summary }) => {
        await agents.setStatus(agent.id, { status: 'done', task: summary });
        const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' });
        if(orchestrator.id !== agent.id) await deliver(orchestrator.id, `${agent.name} finished its part: ${summary}`);

        return { content: 'You are done for now.', stop: 'finish' };
    }
});
