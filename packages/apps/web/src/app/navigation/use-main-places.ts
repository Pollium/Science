import { Place, mainPlaces } from '@/app/navigation/places';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export const useMainPlaces = (): Place[] => {
    const pipelines = useQuery(pipelineRoutes.list).data ?? [];
    const reviews = useQuery(reviewRoutes.list).data ?? [];
    const counts: Record<string, number> = {
        '/review': reviews.filter((item) => item.state === 'waiting').length,
        '/pipelines': pipelines.filter((pipeline) => pipeline.status !== 'done').length
    };

    return mainPlaces.map((place) => ({ ...place, count: counts[place.to] ?? place.count }));
};
