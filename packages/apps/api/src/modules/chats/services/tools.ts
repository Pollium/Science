import { PipelineRecord, labDirectory } from '@/modules/chats/services/lab-directory';
import { parsed } from '@/modules/chats/services/json';
import { AGENT_STATUS_LABEL, KIND_LABEL, ROLE_LABEL, STATUS_LABEL, stageLabel } from '@/modules/chats/services/labels';
import { Llm, ToolCall, ToolSpec } from '@/modules/gateways/services/llm';
import { templates } from '@/modules/templates/services/catalogue';
import { ChatSource, ChatTool, ToolActivity } from '@science/contracts/chats/domain';
import { Cluster } from '@science/contracts/clusters/domain';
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
const PERCENT = 100;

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

const toolOf = (call: ToolCall): ChatTool | null => isTool(call.function.name) ? call.function.name : null;

const idOf = (call: ToolCall): string => parsed(parseId, call.function.arguments)?.id ?? '';

const done = (content: string): ToolResult => ({ content, sources: [], isDone: true });

const refused = (content: string): ToolResult => ({ content, sources: [], isDone: false });

const activeStage = (pipeline: Pipeline): string => {
    const stage = pipeline.stages.find((entry) => entry.state === 'active');

    return stage === undefined ? 'finished' : stageLabel(pipeline.kind, stage.id);
};

const placeOf = (pipeline: Pipeline): string => `${KIND_LABEL[pipeline.kind]}, ${STATUS_LABEL[pipeline.status].toLowerCase()}, at ${activeStage(pipeline).toLowerCase()}`;

const pipelinesText = (pipelines: Pipeline[]): string => {
    if(pipelines.length === 0) return 'The researcher has no pipelines yet.';

    return ['When you write to the researcher, name a pipeline by its title. The id is only for pipeline_read.', ...pipelines.map((pipeline) => [
        `id ${pipeline.id}`,
        placeOf(pipeline),
        pipeline.title,
        `Question: ${pipeline.question}`
    ].join('\n'))].join('\n\n');
};

const pipelineText = ({ pipeline, agents, tasks, reviews }: PipelineRecord): string => {
    const finished = tasks.filter((task) => task.state === 'done').length;
    const waiting = reviews.filter((item) => item.state === 'waiting');

    return [
        `${pipeline.title} (${placeOf(pipeline)})`,
        `Area: ${pipeline.area}`,
        `Question: ${pipeline.question}`,
        `Spent ${pipeline.spend.tokens} tokens, ${pipeline.spend.costUsd} dollars and ${pipeline.spend.computeHours} compute hours so far.`,
        'Agents:',
        ...agents.map((agent) => `${agent.name} (${ROLE_LABEL[agent.role]}), ${AGENT_STATUS_LABEL[agent.status].toLowerCase()}: ${agent.task}`),
        `Tasks: ${finished} of ${tasks.length} done. Open ones:`,
        ...tasks.filter((task) => task.state === 'active' || task.state === 'pending').map((task) => `${task.title} (${task.state})`),
        waiting.length === 0 ? 'Nothing waits for the researcher.' : `Waiting for the researcher: ${waiting.map((item) => item.title).join('; ')}`
    ].join('\n');
};

const clustersText = (clusters: Cluster[]): string => {
    if(clusters.length === 0) return 'The researcher has not connected a machine yet.';

    return clusters.map((cluster) => [
        `${cluster.name} (${cluster.host}), ${cluster.status}, ${cluster.osVersion}, ${cluster.runtime}`,
        `${cluster.cores} cores, ${cluster.memoryGb} GB memory, ${cluster.diskGb} GB disk, load ${Math.round(cluster.load * PERCENT)}%`,
        cluster.gpus.length === 0 ? 'No GPU' : cluster.gpus.map((gpu) => `${gpu.count} × ${gpu.model} with ${gpu.memoryGb} GB`).join(', '),
        `Runs ${cluster.workspaceIds.length} workspaces`
    ].join('\n')).join('\n\n');
};

const templatesText = (): string => templates.map((template) => `${template.name}${template.isDefault ? ' (default)' : ''}, for ${template.venue}. ${template.description}`).join('\n');

export default class LeadTools{
    #labId: string;
    #llm: Llm;

    constructor(labId: string, llm: Llm){
        this.#labId = labId;
        this.#llm = llm;
    }

    async activityOf(call: ToolCall): Promise<ToolActivity[]>{
        const tool = toolOf(call);
        if(tool === null) return [];

        return [{ id: call.id, tool, subject: await this.#subjectOf(call), state: 'running', sources: [] }];
    }

    async run(call: ToolCall): Promise<ToolResult>{
        switch(toolOf(call)){
            case 'literature_search': {
                const query = parsed(parseQuery, call.function.arguments)?.query ?? '';

                return query === '' ? refused('The search needs a query.') : this.#literature(query);
            }
            case 'pipelines_list':
                return done(pipelinesText(await labDirectory.pipelines(this.#labId)));
            case 'pipeline_read': {
                const record = await labDirectory.pipeline(this.#labId, idOf(call));

                return record === null ? refused('No pipeline has that id. Call pipelines_list for the ids.') : done(pipelineText(record));
            }
            case 'clusters_list':
                return done(clustersText(await labDirectory.clusters(this.#labId)));
            case 'templates_list':
                return done(templatesText());
            case null:
                return refused(`There is no tool called ${call.function.name}.`);
        }
    }

    async #subjectOf(call: ToolCall): Promise<string>{
        if(call.function.name === 'literature_search') return parsed(parseQuery, call.function.arguments)?.query ?? '';
        if(call.function.name !== 'pipeline_read') return '';
        const id = idOf(call);
        const pipelines = await labDirectory.pipelines(this.#labId);

        return pipelines.find((pipeline) => pipeline.id === id)?.title ?? id;
    }

    async #literature(query: string): Promise<ToolResult>{
        const results = (await this.#llm.search(query)).slice(0, MAX_SOURCES);
        if(results.length === 0) return done(`The search for "${query}" found nothing.`);

        return {
            content: [
                `Results for "${query}". Cite only these papers and the researcher's files.`,
                ...results.map((result, index) => `[${index + 1}] ${result.title}\n${result.url}\n${result.snippets.slice(0, MAX_SNIPPETS).join(' ')}`)
            ].join('\n\n'),
            sources: results.map((result) => ({ url: result.url, title: result.title })),
            isDone: true
        };
    }
}
