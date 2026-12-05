import { terminalsOf } from '@/mock/terminals';
import { PipelineSection, sectionsOf } from '@/modules/pipelines/utils/tabs';
import { isOpen } from '@/modules/terminals/utils/labels';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export const usePipelineSections = (pipelineId: string): PipelineSection[] => {
    const target = { path: { id: pipelineId } };
    const agents = useQuery(agentRoutes.list, target);
    const papers = useQuery(literatureRoutes.papers, target);
    const reviews = useQuery(reviewRoutes.ofPipeline, target);

    return sectionsOf({
        agents: agents.data?.length ?? 0,
        terminals: terminalsOf(pipelineId).filter(isOpen).length,
        papers: papers.data?.length ?? 0,
        waiting: reviews.data?.filter((item) => item.state === 'waiting').length ?? 0
    });
};
