import Lab from '@/modules/labs/models/Lab';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { CreatePipelineInput, Pipeline } from '@science/contracts/pipelines/domain';

export interface Signed{
    researcherId: string;
    labId: string;
}

export const NEW_PIPELINE: CreatePipelineInput = {
    kind: 'methods',
    title: 'Telling stacking faults from fcc near the melting point',
    question: 'Do structure classifiers keep the hcp layers of a stacking fault distinguishable near melting?',
    area: 'Atomistic simulation',
    seeds: ['10.1088/0965-0393/24/5/055007', '10.1103/PhysRevB.73.054104'],
    templateId: 'arxiv',
    clusterId: '0f9d2c1e-7a7b-4c33-9d55-2f0e8a1b6c41',
    gatewayId: '5b1e9f3a-2c4d-4e6f-8a9b-0c1d2e3f4a5b',
    limits: { spendUsd: 400, gpuHours: null },
    checks: { question: true, everyFigure: false, draft: true },
    project: null
};

export const aLab = async (email: string): Promise<Signed> => {
    const researcher = await Researcher.create({ email, name: 'Ada' }).save();
    const lab = await Lab.create({ name: 'Research lab' }).save();
    await Member.create({ labId: lab.id, researcherId: researcher.id, role: 'owner' }).save();

    return { researcherId: researcher.id, labId: lab.id };
};

export const aPipeline = (labId: string): Promise<Pipeline> => new PipelineService().create(labId, NEW_PIPELINE);
