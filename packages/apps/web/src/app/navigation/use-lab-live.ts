import { inList, upsert } from '@/shared/utils/lists';
import { useChannel } from '@pollium/readable-react/live/useChannel';
import { removeData, setData, updateData } from '@pollium/readable-react/query/data';
import { liveGateway } from '@science/contracts/pipelines/live';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export const useLabLive = () => {
    useChannel(liveGateway, {
        'pipeline.changed': (pipeline) => {
            setData(pipelineRoutes.read, { path: { id: pipeline.id } }, pipeline);
            updateData(pipelineRoutes.list, (pipelines) => upsert(pipelines, pipeline, 'first'));
        },
        'pipeline.removed': ({ id }) => {
            removeData(pipelineRoutes.read, { path: { id } });
            updateData(pipelineRoutes.list, (pipelines) => pipelines.filter((pipeline) => pipeline.id !== id));
        },
        'review.changed': (review) => {
            updateData(reviewRoutes.list, (reviews) => upsert(reviews, review, 'first'));
            setData(reviewRoutes.ofPipeline, { path: { id: review.pipelineId } }, inList((reviews) => upsert(reviews, review, 'first')));
        }
    });
};
