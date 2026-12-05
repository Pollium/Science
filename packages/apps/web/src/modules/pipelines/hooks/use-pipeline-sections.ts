import { PipelineSection, sectionsOf } from '@/modules/pipelines/utils/tabs';
import { isOpen } from '@/modules/terminals/utils/labels';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { terminalRoutes } from '@science/contracts/terminals/routes';

export const usePipelineSections = (pipelineId: string): PipelineSection[] => {
    const target = { path: { id: pipelineId } };
    const agents = useQuery(agentRoutes.list, target);
    const papers = useQuery(literatureRoutes.papers, target);
    const reviews = useQuery(reviewRoutes.ofPipeline, target);
    const terminals = useQuery(terminalRoutes.list, target);

    return sectionsOf({
        agents: agents.data?.length ?? 0,
        terminals: terminals.data?.filter(isOpen).length ?? 0,
        papers: papers.data?.length ?? 0,
        waiting: reviews.data?.filter((item) => item.state === 'waiting').length ?? 0
    });
};
