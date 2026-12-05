import AgentService from '@/modules/agents/services/agents';
import ClusterService from '@/modules/clusters/services/clusters';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewService from '@/modules/reviews/services/reviews';
import TaskService from '@/modules/tasks/services/tasks';
import { Agent } from '@science/contracts/agents/domain';
import { Cluster } from '@science/contracts/clusters/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { PipelineTask } from '@science/contracts/tasks/domain';

export interface PipelineRecord{
    pipeline: Pipeline;
    agents: Agent[];
    tasks: PipelineTask[];
    reviews: ReviewItem[];
}

export interface LabDirectory{
    pipelines(labId: string): Promise<Pipeline[]>;
    pipeline(labId: string, pipelineId: string): Promise<PipelineRecord | null>;
    clusters(labId: string): Promise<Cluster[]>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const readPipeline = async (labId: string, pipelineId: string): Promise<PipelineRecord | null> => {
    if(!UUID.test(pipelineId)) return null;
    try{
        const pipeline = await new PipelineService().read(labId, pipelineId);
        const [agents, tasks, reviews] = await Promise.all([
            new AgentService().listOf(labId, pipelineId),
            new TaskService().listOf(labId, pipelineId),
            new ReviewService().listOf(labId, pipelineId)
        ]);

        return { pipeline, agents, tasks, reviews };
    }catch{
        return null;
    }
};

export const labDirectory: LabDirectory = {
    pipelines: (labId) => new PipelineService().list(labId),
    pipeline: readPipeline,
    clusters: (labId) => new ClusterService().list(labId)
};
