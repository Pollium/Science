import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Agent } from '@science/contracts/agents/domain';
import { agentRoutes } from '@science/contracts/agents/routes';

export const useSendMessage = (pipelineId: string) => {
    const send = useMutation(agentRoutes.send, { path: { id: pipelineId } });

    const write = async (to: Agent, body: string) => {
        try{
            await send.run({ body: { toId: to.id, body } });
            toast(`Sent to ${to.name}.`);
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return (to: Agent, body: string) => void write(to, body);
};
