import Paper from '@/modules/literature/models/Paper';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { toLab } from '@/modules/pipelines/services/live';
import { stagesAt } from '@/modules/pipelines/services/stages';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { In } from 'typeorm';

const pipelineOf = (model: PipelineModel, seedIds: string[]): Pipeline => ({
    id: model.id,
    kind: model.kind,
    title: model.title,
    headline: model.headline,
    question: model.question,
    area: model.area,
    status: model.status,
    stages: stagesAt(model.stage),
    lanes: model.lanes,
    templateId: model.templateId,
    clusterId: model.clusterId,
    movingTo: model.movingTo,
    gatewayId: model.gatewayId,
    workspaceId: model.workspaceId,
    seedIds,
    spend: { tokens: model.tokens, costUsd: model.costUsd, computeHours: model.computeHours },
    limits: model.limits,
    checks: model.checks,
    autopilot: model.autopilot,
    project: model.project,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString()
});

export const presentAll = async (models: PipelineModel[]): Promise<Pipeline[]> => {
    const seeds = await Paper.find({ where: { pipelineId: In(models.map((model) => model.id)), relation: 'seed' }, order: { position: 'ASC' } });

    return models.map((model) => pipelineOf(model, seeds.filter((seed) => seed.pipelineId === model.id).map((seed) => seed.id)));
};

export const present = async (model: PipelineModel): Promise<Pipeline> => {
    const [pipeline] = await presentAll([model]);

    return pipeline;
};

export const announce = async (model: PipelineModel): Promise<Pipeline> => {
    const pipeline = await present(await model.save());
    toLab(model.labId, 'pipeline.changed', pipeline);

    return pipeline;
};
