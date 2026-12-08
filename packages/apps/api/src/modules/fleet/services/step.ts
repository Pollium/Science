import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import { LoopState } from '@/modules/fleet/contracts/states';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import AgentNote from '@/modules/fleet/models/AgentNote';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { compacted } from '@/modules/fleet/services/compact';
import { reasonOf } from '@/modules/fleet/services/failures';
import { hasUnread, markRead, unreadOf } from '@/modules/fleet/services/inbox';
import { halt, mayStartCall, reachedOf } from '@/modules/fleet/services/limits';
import { FAILURES_BEFORE_BLOCKED } from '@/modules/fleet/services/runs';
import { isHeldForPaper } from '@/modules/fleet/services/paper-hold';
import { systemPromptOf } from '@/modules/fleet/services/prompts';
import { claim, stepSoon, wake } from '@/modules/fleet/services/schedule';
import { toolsOf } from '@/modules/fleet/services/tools/roles';
import { Stop, ToolContext, ToolResult, said } from '@/modules/fleet/services/tools/tool';
import { FleetWorkspace } from '@/modules/fleet/services/workspace';
import { Answer, LoopMessage, Picture, QUIET_MS, ToolCall, llmFor, unseen } from '@/modules/gateways/services/llm';
import { modelFor } from '@/modules/gateways/services/role-models';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import Workspace from '@/modules/workspaces/models/Workspace';
import { RuntimeError } from '@pollium/readable-contracts/errors';
import { Not } from 'typeorm';

interface Step{
    run: FleetRun;
    pipeline: PipelineModel;
    loop: AgentLoop;
    notes: AgentNote[];
    history: LoopMessage[];
}

interface Outcome{
    summary: string;
    history: LoopMessage[];
    calls: number;
    stops: Stop[];
}

interface Ran{
    messages: LoopMessage[];
    stops: Stop[];
}

const ANSWER_TOKENS = 8_000;
// oxlint-disable-next-line no-control-regex -- Postgres refuses NUL inside text and jsonb, and binary files or output can carry it
const NUL = /\u0000/g;
const SHOWN = 'These are the images you asked to look at.';
const HELD = 'Waiting for the runs to finish before the paper is written';

const agents = new AgentService();
const pipelines = new PipelineService();

const hasWork = (history: LoopMessage[]): boolean => {
    const last = history.at(-1);

    return last !== undefined && !(last.role === 'assistant' && !('tool_calls' in last));
};

const assistantOf = ({ text, calls }: Answer): LoopMessage => calls.length === 0 ? { role: 'assistant', content: text } : { role: 'assistant', content: text, tool_calls: calls };

const resultOf = async (context: ToolContext, call: ToolCall): Promise<ToolResult> => {
    const tool = toolsOf(context.agent.role).find((entry) => entry.spec.function.name === call.function.name);
    if(tool === undefined) return said(`There is no tool called ${call.function.name}.`);
    try{
        return await tool.call(context, call.function.arguments);
    }catch(error: unknown){
        if(!(error instanceof RuntimeError)) throw error;

        return said(`${call.function.name} failed because ${reasonOf(error)}.`);
    }
};

const toolsRun = async (context: ToolContext, calls: ToolCall[]): Promise<Ran> => {
    const messages: LoopMessage[] = [];
    const stops: Stop[] = [];
    const pictures: Picture[] = [];
    for(const call of calls){
        const { content, stop, pictures: shown = [] } = await resultOf(context, call);
        messages.push({ role: 'tool', tool_call_id: call.id, content: content.replace(NUL, '') });
        stops.push(stop);
        pictures.push(...shown);
    }
    if(pictures.length > 0) messages.push({ role: 'user', content: SHOWN, pictures });

    return { messages, stops };
};

const isAsking = (agentId: string): Promise<boolean> => ReviewItemModel.existsBy({ agentId, state: 'waiting' });

const stateAfter = async (agentId: string, { calls, stops }: Outcome): Promise<LoopState> => {
    if(stops.includes('finish')) return 'done';
    if(calls > 0 && !stops.includes('wait')) return 'ready';

    return await isAsking(agentId) ? 'waiting' : 'idle';
};

const release = async (loop: AgentLoop, state: LoopState) => {
    await AgentLoop.update({ id: loop.id }, { state, claimedBy: null });
    if(state !== 'ready' && await hasUnread(loop.agentId)) await wake(loop.agentId);
};

const hold = async (loop: AgentLoop) => {
    await release(loop, 'ready');
    const agent = await AgentModel.findOneByOrFail({ id: loop.agentId });
    if(agent.status === 'working') await agents.setStatus(agent.id, { status: 'idle', task: agent.task });
};

const rest = async (loop: AgentLoop, agent: AgentModel) => {
    await AgentLoop.update({ id: loop.id }, { state: 'idle', claimedBy: null });
    if(agent.status === 'working') await agents.setStatus(agent.id, { status: 'idle', task: HELD });
};

const callsInFlight = (loop: AgentLoop): Promise<number> => AgentLoop.countBy({ pipelineId: loop.pipelineId, state: 'thinking', id: Not(loop.id) });

const resumeHeld = async (loop: AgentLoop) => {
    const held = await AgentLoop.findBy({ pipelineId: loop.pipelineId, state: 'ready', id: Not(loop.id) });
    for(const other of held) await stepSoon(other.agentId);
};

const settle = async ({ run, loop, notes }: Step, outcome: Outcome) => {
    const state = await stateAfter(loop.agentId, outcome);
    await AgentLoop.update({ id: loop.id }, { state, claimedBy: null, history: outcome.history, summary: outcome.summary, steps: loop.steps + 1, failures: 0 });
    await markRead(notes);
    if(outcome.calls > 0 && run.nudges > 0) await FleetRun.update({ id: run.id }, { nudges: 0, nudgedAt: null });
    const agent = await AgentModel.findOneByOrFail({ id: loop.agentId });
    if(state === 'idle' && agent.status === 'working') await agents.setStatus(agent.id, { status: 'idle', task: agent.task });
    if(state === 'ready') await stepSoon(loop.agentId);
    else if(await hasUnread(loop.agentId)) await wake(loop.agentId);
    await resumeHeld(loop);
};

const think = async (step: Step) => {
    const { run, pipeline, loop, history } = step;
    const agent = await AgentModel.findOneByOrFail({ id: loop.agentId });
    if(agent.status !== 'working') await agents.setStatus(agent.id, { status: 'working', task: agent.task });
    const llm = await llmFor(run.labId, pipeline.gatewayId);
    const model = await modelFor(run.labId, agent.role);
    const system = await systemPromptOf({ pipeline, agent, summary: loop.summary });
    const answer = await llm.converse({ model, messages: [{ role: 'system', content: system }, ...history], tools: toolsOf(agent.role).map((tool) => tool.spec), maxTokens: ANSWER_TOKENS, pipelineId: pipeline.id, quietMs: QUIET_MS });
    await pipelines.addSpend(pipeline.id, { agentId: agent.id, ...answer.usage, computeHours: 0 });
    const workspace = new FleetWorkspace(await Workspace.findOneByOrFail({ pipelineId: pipeline.id }));
    const { messages, stops } = await toolsRun({ run, pipeline, agent, loop, workspace, llm }, answer.calls);
    const memory = await compacted({ llm, model, pipelineId: pipeline.id, agentId: agent.id, summary: loop.summary, history: [...history.map(unseen), assistantOf(answer), ...messages] });
    await settle(step, { ...memory, calls: answer.calls.length, stops });
};

const stepClaimed = async (loop: AgentLoop) => {
    const run = await FleetRun.findOneBy({ pipelineId: loop.pipelineId });
    if(run === null || run.state === 'finished') return release(loop, 'done');
    const pipeline = await pipelineModel(loop.pipelineId);
    if(run.state !== 'running' || pipeline.status === 'paused') return hold(loop);
    const reached = reachedOf(pipeline);
    if(reached.length > 0){
        await halt(run, pipeline, reached);
        return hold(loop);
    }
    const agent = await AgentModel.findOneByOrFail({ id: loop.agentId });
    if(isHeldForPaper(pipeline, agent.role)) return rest(loop, agent);
    if(!mayStartCall(pipeline, await callsInFlight(loop))) return release(loop, 'ready');
    const notes = await unreadOf(loop.agentId);
    const history: LoopMessage[] = notes.length === 0 ? loop.history : [...loop.history, { role: 'user', content: notes.map((note) => note.text).join('\n\n') }];
    if(!hasWork(history)) return release(loop, await isAsking(loop.agentId) ? 'waiting' : 'idle');
    await think({ run, pipeline, loop, notes, history });
};

const failed = async (loop: AgentLoop, error: unknown) => {
    const failures = loop.failures + 1;
    const isBlocked = failures >= FAILURES_BEFORE_BLOCKED;
    await AgentLoop.update({ id: loop.id }, { state: isBlocked ? 'idle' : 'ready', claimedBy: null, failures });
    if(!isBlocked) return;
    const agent = await AgentModel.findOneByOrFail({ id: loop.agentId });
    const reason = error instanceof Error ? error.message : String(error);
    await agents.setStatus(agent.id, { status: 'blocked', task: `Stopped after ${failures} failed steps (${reason}). A message wakes it again` });
};

export const stepAgent = async (agentId: string) => {
    const loop = await claim(agentId);
    if(loop === null) return;
    try{
        await stepClaimed(loop);
    }catch(error: unknown){
        await failed(loop, error);
        throw error;
    }
};
