import AgentService, { NewAgent } from '@/modules/agents/services/agents';
import { ownedChat } from '@/modules/chats/services/owned';
import Cluster from '@/modules/clusters/models/Cluster';
import Gateway from '@/modules/gateways/models/Gateway';
import LiteratureService, { unresolvedSeed } from '@/modules/literature/services/literature';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { toLab } from '@/modules/pipelines/services/live';
import { ownedPipeline, pipelineModel } from '@/modules/pipelines/services/owned';
import { announce, present, presentAll } from '@/modules/pipelines/services/present';
import { FIRST_STAGE, stageAfter } from '@/modules/pipelines/services/stages';
import ProjectImport from '@/modules/projects/models/ProjectImport';
import ProjectService from '@/modules/projects/services/projects';
import { templateOf } from '@/modules/templates/services/catalogue';
import { eventBus } from '@pollium/readable/events/EventBus';
import { parseId } from '@pollium/readable/http/params';
import { CreatePipelineInput, Limits, Pipeline, PipelineStatus } from '@science/contracts/pipelines/domain';
import { PipelineErrors } from '@science/contracts/pipelines/errors';
import { ProjectErrors } from '@science/contracts/projects/errors';

export interface PipelineEvent{
    labId: string;
    pipelineId: string;
}

export interface Usage{
    agentId: string | null;
    tokens: number;
    costUsd: number;
    computeHours: number;
}

declare global{
    interface EventMap{
        'pipeline.created': PipelineEvent;
        'pipeline.paused': PipelineEvent;
        'pipeline.resumed': PipelineEvent;
        'pipeline.autopiloted': PipelineEvent;
        'pipeline.removed': PipelineEvent;
    }
}

const ORCHESTRATOR: NewAgent = {
    role: 'orchestrator',
    name: 'Orchestrator',
    model: 'claude-opus-5-5',
    status: 'planned',
    task: 'Will write the plan as tasks and create the agents it needs',
    lane: 0,
    row: 0
};

const FIRST_LANES = [''];

const projects = new ProjectService();

const templateIdOf = (input: CreatePipelineInput): string => {
    if(input.templateId === null || templateOf(input.templateId) === undefined) throw PipelineErrors.UnknownTemplate();

    return input.templateId;
};

const seedsOf = (input: CreatePipelineInput): string[] => [...new Set(input.seeds.map((seed) => seed.trim()).filter((seed) => seed !== ''))];

const projectOf = async (labId: string, input: CreatePipelineInput): Promise<ProjectImport | null> => {
    if(input.kind !== 'revision') return null;
    if(input.projectId === null) throw PipelineErrors.ProjectMissing();

    return projects.unclaimed(labId, parseId(input.projectId));
};

const chatIdOf = async (labId: string, researcherId: string, input: CreatePipelineInput): Promise<string | null> => {
    if(input.chatId === null) return null;

    return (await ownedChat({ labId, researcherId }, parseId(input.chatId))).id;
};

export default class PipelineService{
    #agents = new AgentService();
    #literature = new LiteratureService();

    async list(labId: string): Promise<Pipeline[]>{
        return presentAll(await PipelineModel.find({ where: { labId }, order: { createdAt: 'DESC', id: 'DESC' } }));
    }

    async read(labId: string, pipelineId: string): Promise<Pipeline>{
        return present(await ownedPipeline(labId, pipelineId));
    }

    async create(labId: string, researcherId: string, input: CreatePipelineInput): Promise<Pipeline>{
        const title = input.title.trim();
        if(title === '') throw PipelineErrors.Untitled();
        const project = await projectOf(labId, input);
        const chatId = await chatIdOf(labId, researcherId, input);
        const clusterId = parseId(input.clusterId);
        const gatewayId = parseId(input.gatewayId);
        if(!await Cluster.existsBy({ id: clusterId, labId })) throw PipelineErrors.UnknownCluster();
        if(!await Gateway.existsBy({ id: gatewayId, labId })) throw PipelineErrors.UnknownGateway();
        const model = await PipelineModel.create({
            labId,
            kind: input.kind,
            title,
            headline: '',
            question: input.question.trim(),
            area: input.area.trim(),
            status: 'running',
            pausedFrom: null,
            stage: FIRST_STAGE,
            lanes: FIRST_LANES,
            templateId: project === null ? templateIdOf(input) : project.templateId,
            clusterId,
            movingTo: null,
            gatewayId,
            workspaceId: null,
            limits: input.limits,
            checks: input.checks,
            autopilot: input.autopilot,
            project: project === null ? null : await projects.importedOf(project),
            chatId
        }).save();
        if(project !== null && !await projects.claim(project.id, model.id)){
            await model.remove();
            throw ProjectErrors.NotFound();
        }
        await this.#agents.create(model.id, ORCHESTRATOR);
        for(const seed of seedsOf(input)) await this.#literature.addPaper(model.id, unresolvedSeed(seed));
        const pipeline = await present(model);
        toLab(labId, 'pipeline.changed', pipeline);
        eventBus.emit('pipeline.created', { labId, pipelineId: model.id });

        return pipeline;
    }

    async pause(labId: string, pipelineId: string): Promise<Pipeline>{
        const model = await ownedPipeline(labId, pipelineId);
        if(model.status === 'done') throw PipelineErrors.Finished();
        if(model.status === 'paused') return present(model);
        const pipeline = await announce(Object.assign(model, { status: 'paused', pausedFrom: model.status }));
        eventBus.emit('pipeline.paused', { labId, pipelineId });

        return pipeline;
    }

    async resume(labId: string, pipelineId: string): Promise<Pipeline>{
        const model = await ownedPipeline(labId, pipelineId);
        if(model.status !== 'paused') return present(model);
        if(model.movingTo !== null) throw PipelineErrors.Moving();
        const pipeline = await announce(Object.assign(model, { status: model.pausedFrom ?? 'running', pausedFrom: null }));
        eventBus.emit('pipeline.resumed', { labId, pipelineId });

        return pipeline;
    }

    async setAutopilot(labId: string, pipelineId: string, autopilot: boolean): Promise<Pipeline>{
        const model = await ownedPipeline(labId, pipelineId);
        if(model.autopilot === autopilot) return present(model);
        const pipeline = await announce(Object.assign(model, { autopilot }));
        if(autopilot) eventBus.emit('pipeline.autopiloted', { labId, pipelineId });

        return pipeline;
    }

    async remove(labId: string, pipelineId: string): Promise<void>{
        const model = await ownedPipeline(labId, pipelineId);
        if(model.movingTo !== null) throw PipelineErrors.Moving();
        await model.remove();
        toLab(labId, 'pipeline.removed', { id: pipelineId });
        eventBus.emit('pipeline.removed', { labId, pipelineId });
    }

    async advanceStage(pipelineId: string): Promise<Pipeline>{
        const model = await pipelineModel(pipelineId);
        if(model.stage === 'complete') throw PipelineErrors.Finished();
        const stage = stageAfter(model.stage);
        if(stage !== 'complete') return announce(Object.assign(model, { stage }));

        return announce(Object.assign(model, { stage, status: 'done', pausedFrom: null }));
    }

    async addSpend(pipelineId: string, usage: Usage): Promise<Pipeline>{
        const model = await pipelineModel(pipelineId);
        if(usage.agentId !== null) await this.#agents.addTokens(usage.agentId, usage.tokens);

        return announce(Object.assign(model, {
            tokens: model.tokens + usage.tokens,
            costUsd: model.costUsd + usage.costUsd,
            computeHours: model.computeHours + usage.computeHours
        }));
    }

    async setLanes(pipelineId: string, lanes: string[]): Promise<Pipeline>{
        return announce(Object.assign(await pipelineModel(pipelineId), { lanes }));
    }

    async setWorkspace(pipelineId: string, workspaceId: string): Promise<Pipeline>{
        return announce(Object.assign(await pipelineModel(pipelineId), { workspaceId }));
    }

    async setLimits(pipelineId: string, limits: Limits): Promise<Pipeline>{
        return announce(Object.assign(await pipelineModel(pipelineId), { limits }));
    }

    async setMoving(pipelineId: string, movingTo: string | null): Promise<Pipeline>{
        return announce(Object.assign(await pipelineModel(pipelineId), { movingTo }));
    }

    async setCluster(pipelineId: string, clusterId: string): Promise<Pipeline>{
        return announce(Object.assign(await pipelineModel(pipelineId), { clusterId, movingTo: null }));
    }

    async setStatus(pipelineId: string, status: Exclude<PipelineStatus, 'paused'>): Promise<Pipeline>{
        const model = await pipelineModel(pipelineId);
        if(model.status === 'paused') return announce(Object.assign(model, { pausedFrom: status }));

        return announce(Object.assign(model, { status }));
    }
}
