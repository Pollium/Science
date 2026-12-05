import { toastFailure } from '@/modules/pipelines/utils/copy';
import { inList } from '@/shared/utils/lists';
import { setData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { CommentDecision } from '@science/contracts/reviews/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export const useCommentDecision = (pipelineId: string) => {
    const decision = useMutation(reviewRoutes.decideComment, {
        optimistic: (input, { path }) => setData(reviewRoutes.comments, { path: { id: pipelineId } }, inList((comments) => comments.map((comment) => comment.id === path.commentId ? { ...comment, decision: input.decision } : comment)))
    });

    const send = async (commentId: string, next: CommentDecision) => {
        try{
            await decision.run({ path: { id: pipelineId, commentId }, body: { decision: next } });
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return (commentId: string, next: CommentDecision) => void send(commentId, next);
};
