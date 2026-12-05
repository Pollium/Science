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

export const labDirectory: LabDirectory = {
    pipelines: async () => [],
    pipeline: async () => null,
    clusters: async () => []
};
