import AgentModel from '@/modules/agents/models/Agent';
import { standardPart } from '@/modules/fleet/services/bundle';
import { taskNumberOf } from '@/modules/fleet/services/tools/tasks';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import PipelineTaskModel from '@/modules/tasks/models/PipelineTask';
import { AgentRole } from '@science/contracts/agents/domain';
import { Limits } from '@science/contracts/pipelines/domain';
import { In } from 'typeorm';

interface Situation{
    pipeline: PipelineModel;
    agent: AgentModel;
    summary: string;
}

const prompts = import.meta.glob<string>('../prompts/*.md', { query: '?raw', import: 'default', eager: true });

const promptOf = (name: string): string => prompts[`../prompts/${name}.md`].trim();

const WRITING = standardPart('writing.md', 0);
const REVISION_PASS = standardPart('writing.md', 3);
const FIGURES = standardPart('figures.md', 0);
const STANDARDS: Partial<Record<AgentRole, string[]>> = { writer: [WRITING], editor: [WRITING, REVISION_PASS], figures: [FIGURES] };
const OPEN_TASKS_SHOWN = 40;
const STAGES = 'survey, gap, plan, run, write, critique, review';

const yesOrNo = (asked: boolean): string => asked ? 'yes' : 'no';

const limitsOf = ({ tokens, spendUsd, gpuHours }: Limits): string => [
    tokens === null ? 'no token limit' : `${tokens} tokens`,
    spendUsd === null ? 'no limit on spend' : `${spendUsd} USD on models`,
    gpuHours === null ? 'no limit on GPU hours' : `${gpuHours} GPU hours`
].join(', ');

const pipelineOf = (pipeline: PipelineModel): string => [
    '## This pipeline',
    `Title: ${pipeline.title}`,
    `Kind: ${pipeline.kind}`,
    `Area: ${pipeline.area === '' ? 'not given' : pipeline.area}`,
    `Question: ${pipeline.question === '' ? 'not chosen yet' : pipeline.question}`,
    `Stage: ${pipeline.stage}, of ${STAGES}`,
    `The researcher asked to approve the question before compute is spent: ${yesOrNo(pipeline.checks.question)}. To see every figure, rather than only those the fleet is unsure of: ${yesOrNo(pipeline.checks.everyFigure)}. To sign off the draft before it is final: ${yesOrNo(pipeline.checks.draft)}. Autopilot, where the checkpoints, the limits and the comments on the paper are decided for the researcher as you raise them and only the sign-off stays theirs: ${yesOrNo(pipeline.autopilot)}.`,
    `Limits: ${limitsOf(pipeline.limits)}. Spent so far: ${pipeline.tokens} tokens, ${pipeline.costUsd.toFixed(2)} USD and ${pipeline.computeHours.toFixed(2)} compute hours.`
].join('\n');

const fleetOf = (pipeline: PipelineModel, fleet: AgentModel[]): string => [
    '## The fleet',
    ...fleet.map((agent) => `- ${agent.name}, ${agent.role}, ${pipeline.lanes[agent.lane] === '' ? 'first lane' : `lane ${pipeline.lanes[agent.lane]}`}, ${agent.status}: ${agent.task}`)
].join('\n');

const tasksOf = (tasks: PipelineTaskModel[], fleet: AgentModel[]): string => {
    if(tasks.length === 0) return '## Open tasks\nNone yet.';
    const ownerOf = (task: PipelineTaskModel): string => fleet.find((agent) => agent.id === task.ownerId)?.name ?? 'nobody';

    return ['## Open tasks', ...tasks.slice(0, OPEN_TASKS_SHOWN).map((task) => `- Task ${taskNumberOf(task)}, ${task.state}, owned by ${ownerOf(task)}: ${task.title}`)].join('\n');
};

export const systemPromptOf = async ({ pipeline, agent, summary }: Situation): Promise<string> => {
    const fleet = await AgentModel.find({ where: { pipelineId: pipeline.id }, order: { lane: 'ASC', row: 'ASC' } });
    const tasks = await PipelineTaskModel.find({ where: { pipelineId: pipeline.id, state: In(['pending', 'active']) }, order: { position: 'ASC' } });

    return [
        promptOf('fleet'),
        promptOf(agent.role),
        ...(STANDARDS[agent.role] ?? []),
        pipelineOf(pipeline),
        fleetOf(pipeline, fleet),
        tasksOf(tasks, fleet),
        `## You\nYou are ${agent.name}.`,
        summary === '' ? '' : `## What you did earlier, in your own summary\n${summary}`
    ].filter((part) => part !== '').join('\n\n');
};

export const COMPACT_PROMPT = promptOf('compact');
