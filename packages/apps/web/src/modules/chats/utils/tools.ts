import { agentsOf } from '@/mock/agents';
import { clusters } from '@/mock/clusters';
import { pipelineById, pipelines } from '@/mock/pipelines';
import { reviewsOf } from '@/mock/reviews';
import { tasksOf } from '@/mock/tasks';
import { templates } from '@/mock/templates';
import { AGENT_STATUS_LABEL, KIND_LABEL, ROLE_LABEL, STATUS_LABEL, stageLabel } from '@/modules/pipelines/utils/labels';
import { ToolCall, ToolSpec, search } from '@/shared/utils/gateway';
import { parsed } from '@/shared/utils/json';
import { ChatSource, ChatTool } from '@science/contracts/chats/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import typia from 'typia';

export interface ToolResult{
    content: string;
    sources: ChatSource[];
    isDone: boolean;
}

const MAX_SOURCES = 6;
const MAX_SNIPPETS = 2;
const NO_ARGUMENTS = { type: 'object', properties: {} };

const parseQuery = typia.json.createIsParse<{ query: string }>();
const parseId = typia.json.createIsParse<{ id: string }>();
const isTool = typia.createIs<ChatTool>();

export const TOOLS: ToolSpec[] = [
    {
        type: 'function',
        function: {
            name: 'literature_search',
            description: 'Search the published literature on the web. Use it before you say whether a question is open or already answered, and to find every paper you cite. Run several searches with different wording when the first one comes back thin.',
            parameters: { type: 'object', properties: { query: { type: 'string', description: 'What a researcher would type into a search engine, in at most twelve words' } }, required: ['query'] }
        }
    },
    {
        type: 'function',
        function: {
            name: 'pipelines_list',
            description: 'List the pipelines the researcher already runs, with their kind, question, stage and status. Use it when the researcher mentions their own work, and before you propose a pipeline that might repeat one.',
            parameters: NO_ARGUMENTS
        }
    },
    {
        type: 'function',
        function: {
            name: 'pipeline_read',
            description: 'Read one pipeline in full, with its agents and what each is doing, its tasks and the decisions it waits on.',
            parameters: { type: 'object', properties: { id: { type: 'string', description: 'The id that pipelines_list gives' } }, required: ['id'] }
        }
    },
    {
        type: 'function',
        function: {
            name: 'clusters_list',
            description: 'List the machines the researcher has connected, with cores, memory, GPUs, load and status. Use it before you say whether the compute a plan needs is there.',
            parameters: NO_ARGUMENTS
        }
    },
    {
        type: 'function',
        function: {
            name: 'templates_list',
            description: 'List the paper templates a pipeline can write in, with the venue each one is for.',
            parameters: NO_ARGUMENTS
        }
    }
];

export const toolOf = (call: ToolCall): ChatTool | null => isTool(call.function.name) ? call.function.name : null;

const activeStage = (pipeline: Pipeline): string => {
    const stage = pipeline.stages.find((entry) => entry.state === 'active');

    return stage === undefined ? 'finished' : stageLabel(pipeline.kind, stage.id);
};

export const subjectOf = (call: ToolCall): string => {
    if(call.function.name === 'literature_search') return parsed(parseQuery, call.function.arguments)?.query ?? '';
    if(call.function.name !== 'pipeline_read') return '';
    const id = parsed(parseId, call.function.arguments)?.id ?? '';

    return pipelineById(id)?.title ?? id;
};

const literature = async (query: string): Promise<ToolResult> => {
    const results = (await search(query)).slice(0, MAX_SOURCES);
    if(results.length === 0) return { content: `The search for "${query}" found nothing.`, sources: [], isDone: true };

    return {
        content: [
            `Results for "${query}". Cite only these papers and the researcher's files.`,
            ...results.map((result, index) => `[${index + 1}] ${result.title}\n${result.url}\n${result.snippets.slice(0, MAX_SNIPPETS).join(' ')}`)
        ].join('\n\n'),
        sources: results.map((result) => ({ url: result.url, title: result.title })),
        isDone: true
    };
};

const listPipelines = (): string => ['When you write to the researcher, name a pipeline by its title. The id is only for pipeline_read.', ...pipelines.map((pipeline) => [
    `id ${pipeline.id}`,
    `${KIND_LABEL[pipeline.kind]}, ${STATUS_LABEL[pipeline.status].toLowerCase()}, at ${activeStage(pipeline).toLowerCase()}`,
    pipeline.title,
    `Question: ${pipeline.question}`
].join('\n'))].join('\n\n');

const readPipeline = (id: string): string | null => {
    const pipeline = pipelineById(id);
    if(pipeline === undefined) return null;
    const tasks = tasksOf(id);
    const done = tasks.filter((task) => task.state === 'done').length;
    const waiting = reviewsOf(id).filter((item) => item.state === 'waiting');

    return [
        `${pipeline.title} (${KIND_LABEL[pipeline.kind]}, ${STATUS_LABEL[pipeline.status].toLowerCase()}, at ${activeStage(pipeline).toLowerCase()})`,
        `Area: ${pipeline.area}`,
        `Question: ${pipeline.question}`,
        `Spent ${pipeline.spend.tokens} tokens, ${pipeline.spend.costUsd} dollars and ${pipeline.spend.computeHours} compute hours so far.`,
        'Agents:',
        ...agentsOf(id).map((agent) => `${agent.name} (${ROLE_LABEL[agent.role]}), ${AGENT_STATUS_LABEL[agent.status].toLowerCase()}: ${agent.task}`),
        `Tasks: ${done} of ${tasks.length} done. Open ones:`,
        ...tasks.filter((task) => task.state === 'active' || task.state === 'pending').map((task) => `${task.title} (${task.state})`),
        waiting.length === 0 ? 'Nothing waits for the researcher.' : `Waiting for the researcher: ${waiting.map((item) => item.title).join('; ')}`
    ].join('\n');
};

const listClusters = (): string => clusters.map((cluster) => [
    `${cluster.name} (${cluster.host}), ${cluster.status}, ${cluster.osVersion}, ${cluster.runtime}`,
    `${cluster.cores} cores, ${cluster.memoryGb} GB memory, ${cluster.diskGb} GB disk, load ${Math.round(cluster.load * 100)}%`,
    cluster.gpus.length === 0 ? 'No GPU' : cluster.gpus.map((gpu) => `${gpu.count} × ${gpu.model} with ${gpu.memoryGb} GB`).join(', '),
    `Runs ${cluster.workspaceIds.length} workspaces`
].join('\n')).join('\n\n');

const listTemplates = (): string => templates.map((template) => `${template.name}${template.isDefault ? ' (default)' : ''}, for ${template.venue}. ${template.description}`).join('\n');

const done = (content: string): ToolResult => ({ content, sources: [], isDone: true });

export const runTool = async (call: ToolCall): Promise<ToolResult> => {
    switch(toolOf(call)){
        case 'literature_search': {
            const query = parsed(parseQuery, call.function.arguments)?.query ?? '';

            return query === '' ? { content: 'The search needs a query.', sources: [], isDone: false } : literature(query);
        }
        case 'pipelines_list':
            return done(listPipelines());
        case 'pipeline_read': {
            const content = readPipeline(parsed(parseId, call.function.arguments)?.id ?? '');

            return content === null ? { content: 'No pipeline has that id. Call pipelines_list for the ids.', sources: [], isDone: false } : done(content);
        }
        case 'clusters_list':
            return done(listClusters());
        case 'templates_list':
            return done(listTemplates());
        case null:
            return { content: `There is no tool called ${call.function.name}.`, sources: [], isDone: false };
    }
};
