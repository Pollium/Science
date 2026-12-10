import { clusterCopy } from '@/modules/clusters/utils/copy';
import { toastFailure } from '@/shared/utils/failure';
import { updateData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { clusterRoutes } from '@science/contracts/clusters/routes';

export const useClusterActions = (id: string) => {
    const path = { id };
    const renameCluster = useMutation(clusterRoutes.rename, {
        path,
        optimistic: ({ name }) => updateData(clusterRoutes.list, (clusters) => clusters.map((each) => each.id === id ? { ...each, name } : each))
    });
    const removeCluster = useMutation(clusterRoutes.remove, { path });

    const rename = async (name: string) => {
        try{
            await renameCluster.run({ body: { name } });
        }catch(cause){
            toastFailure(cause, clusterCopy);
        }
    };

    const remove = async () => {
        try{
            await removeCluster.run();
        }catch(cause){
            toastFailure(cause, clusterCopy);
        }
    };

    return { rename, remove };
};
