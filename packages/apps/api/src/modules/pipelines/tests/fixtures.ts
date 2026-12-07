import Cluster from '@/modules/clusters/models/Cluster';
import Gateway from '@/modules/gateways/models/Gateway';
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
    limits: { tokens: null, spendUsd: 400, gpuHours: null },
    checks: { question: true, everyFigure: false, draft: true },
    autopilot: false,
    projectId: null,
    chatId: null
};

export const aLab = async (email: string): Promise<Signed> => {
    const researcher = await Researcher.create({ email, name: 'Ada' }).save();
    const lab = await Lab.create({ name: 'Research lab' }).save();
    await Member.create({ labId: lab.id, researcherId: researcher.id, role: 'owner' }).save();

    return { researcherId: researcher.id, labId: lab.id };
};

export const aCluster = (labId: string): Promise<Cluster> => Cluster.create({
    labId,
    name: 'Office workstation',
    host: 'ws-office',
    os: 'linux',
    osVersion: 'Ubuntu 24.04',
    cores: 24,
    memoryGb: 64,
    diskGb: 2_000,
    gpus: [],
    runtime: 'Docker 27.3',
    load: 0,
    isConnected: false,
    connectedAt: new Date(),
    lastSeenAt: new Date(),
    credentialHash: null
}).save();

export const aGateway = (labId: string): Promise<Gateway> => Gateway.create({
    labId,
    name: 'Pollium Gateway',
    baseUrl: 'https://gateway.pollium.io',
    encryptedKey: null,
    keyHint: '',
    isDefault: true,
    endpoints: [],
    models: ['claude-opus-5-5']
}).save();

export const newPipelineFor = async (labId: string): Promise<CreatePipelineInput> => ({
    ...NEW_PIPELINE,
    clusterId: (await aCluster(labId)).id,
    gatewayId: (await aGateway(labId)).id
});

export const memberOf = async (labId: string): Promise<string> => (await Member.findOneByOrFail({ labId })).researcherId;

export const aPipeline = async (labId: string): Promise<Pipeline> => new PipelineService().create(labId, await memberOf(labId), await newPipelineFor(labId));
