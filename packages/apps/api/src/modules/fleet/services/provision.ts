import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import Cluster from '@/modules/clusters/models/Cluster';
import { FleetErrors } from '@/modules/fleet/contracts/errors';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { briefOf, importNoticeOf } from '@/modules/fleet/services/brief';
import { craftFiles, hasTemplate, templateFiles } from '@/modules/fleet/services/bundle';
import { reasonOf } from '@/modules/fleet/services/failures';
import { deliver } from '@/modules/fleet/services/inbox';
import { PAPER, refreshDraft } from '@/modules/fleet/services/paper';
import { PROCESS } from '@/modules/fleet/services/schedule';
import { FleetWorkspace } from '@/modules/fleet/services/workspace';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { templateFor, templatesOf } from '@/modules/templates/services/lab-templates';
import Workspace from '@/modules/workspaces/models/Workspace';
import { RuntimeError } from '@pollium/readable-contracts/errors';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { PaperTemplate } from '@science/contracts/templates/domain';

const WORKSPACE_IMAGE = 'science-workspace:dev';
const WORKSPACES = 'pipelines';
const CRAFT = 'craft';
const TITLE_PLACEHOLDER = 'Title of the paper';
const MACHINE_SHARE = 0.5;
const LATEX_SPECIAL = /[\\{}$&#^_%~]/g;
const LATEX_ESCAPES: Record<string, string> = { '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };

const agents = new AgentService();
const pipelines = new PipelineService();

const shareOf = (amount: number): number => Math.max(1, Math.floor(amount * MACHINE_SHARE));

const latexOf = (text: string): string => text.replace(LATEX_SPECIAL, (special) => LATEX_ESCAPES[special] ?? `\\${special}`);

const editorUrlOf = (workspaceId: string): string => `/workspaces/${workspaceId}/`;

const workspaceOf = async (pipeline: PipelineModel): Promise<Workspace> => {
    const known = await Workspace.findOneBy({ pipelineId: pipeline.id });
    if(known !== null) return known;
    const cluster = await Cluster.findOneByOrFail({ id: pipeline.clusterId, labId: pipeline.labId });
    const workspace = Workspace.create({
        labId: pipeline.labId,
        pipelineId: pipeline.id,
        clusterId: cluster.id,
        image: WORKSPACE_IMAGE,
        path: `${WORKSPACES}/${pipeline.id}`,
        cpuLimit: shareOf(cluster.cores),
        memoryGb: shareOf(cluster.memoryGb),
        tools: []
    });

    return Object.assign(workspace, { editorUrl: editorUrlOf(workspace.id) }).save();
};

const templateOfPipeline = async (pipeline: PipelineModel): Promise<PaperTemplate> => {
    if(pipeline.templateId !== null) return templateFor(pipeline.labId, pipeline.templateId);
    const fallback = (await templatesOf(pipeline.labId)).find((template) => template.isDefault);
    if(fallback === undefined) throw FleetErrors.UnknownTemplate();

    return fallback;
};

const copyPaper = async (workspace: FleetWorkspace, pipeline: PipelineModel, template: PaperTemplate) => {
    if(!hasTemplate(template.id)) throw FleetErrors.UnknownTemplate(template.id);
    for(const file of templateFiles(template.id)){
        await workspace.write(`${PAPER}/${file.path}`, file.text.replaceAll(TITLE_PLACEHOLDER, latexOf(pipeline.title)));
    }
    for(const file of craftFiles()) await workspace.write(`${CRAFT}/${file.path}`, file.text);
};

const startOrchestrator = async (pipeline: PipelineModel, template: PaperTemplate) => {
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' });
    await AgentLoop.create({ agentId: orchestrator.id, pipelineId: pipeline.id, state: 'idle', claimedBy: null, history: [], summary: '', steps: 0, searches: 0 }).save();
    if(pipeline.kind === 'revision') await agents.post(pipeline.id, { fromId: orchestrator.id, toId: RESEARCHER, kind: 'note', body: importNoticeOf(pipeline, template) });
    await agents.setStatus(orchestrator.id, { status: 'working', task: 'Writing the plan as tasks' });
    await deliver(orchestrator.id, await briefOf(pipeline, template));
};

const prepare = async (pipeline: PipelineModel): Promise<PaperTemplate> => {
    const model = await workspaceOf(pipeline);
    const workspace = new FleetWorkspace(model);
    await workspace.start();
    await pipelines.setWorkspace(pipeline.id, model.id);
    const template = await templateOfPipeline(pipeline);
    await copyPaper(workspace, pipeline, template);
    await refreshDraft(pipeline.id, workspace, null);

    return template;
};

const surface = async (pipeline: PipelineModel, error: unknown) => {
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' });
    const reason = error instanceof RuntimeError ? reasonOf(error) : 'something failed that the api log describes';
    await agents.setStatus(orchestrator.id, { status: 'blocked', task: `Could not start the workspace yet, because ${reason}. Trying again every minute` });
};

export const provision = async (pipelineId: string) => {
    const { affected } = await FleetRun.update({ pipelineId, state: 'starting' }, { state: 'provisioning', claimedBy: PROCESS });
    if(affected !== 1) return;
    const pipeline = await pipelineModel(pipelineId);
    try{
        const template = await prepare(pipeline);
        await FleetRun.update({ pipelineId }, { state: 'running', claimedBy: null });
        if(!(await AgentLoop.existsBy({ pipelineId }))) await startOrchestrator(pipeline, template);
    }catch(error: unknown){
        await FleetRun.update({ pipelineId }, { state: 'starting', claimedBy: null });
        await surface(pipeline, error);
        throw error;
    }
};
