import AgentModel from '@/modules/agents/models/Agent';
import { deliver, hasUnread } from '@/modules/fleet/services/inbox';
import { wake } from '@/modules/fleet/services/schedule';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { isBefore } from '@/modules/pipelines/services/stages';
import { AgentRole } from '@science/contracts/agents/domain';

const PAPER_ROLES = new Set<AgentRole>(['writer', 'editor', 'reviewer', 'citations']);
const WRITE = 'write';
const STARTED = 'The runs are done and the pipeline is now in the write stage, so start on the paper from plan/question.md, plan/plan.md and what the analysis wrote, and read the messages and tasks that reached you while the runs went on.';

export const isHeldForPaper = (pipeline: PipelineModel, role: AgentRole): boolean => pipeline.kind !== 'revision' && PAPER_ROLES.has(role) && isBefore(pipeline.stage, WRITE);

export const releasePaperAgents = async (pipelineId: string) => {
    const held = (await AgentModel.findBy({ pipelineId })).filter((agent) => PAPER_ROLES.has(agent.role) && agent.status !== 'done');
    for(const agent of held){
        if(agent.role === 'writer') await deliver(agent.id, STARTED);
        else if(await hasUnread(agent.id)) await wake(agent.id);
    }
};
