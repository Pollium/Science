import ConfirmDialog from '@/shared/components/ConfirmDialog';
import SelectField from '@/shared/components/SelectField';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { useState } from 'react';

const SETTLED = new Set(['paused', 'done']);

const ClusterSelect = ({ pipeline }: { pipeline: Pipeline }) => {
    const clusters = useQuery(clusterRoutes.list).data ?? [];
    const move = useMutation(pipelineRoutes.move, { path: { id: pipeline.id } });
    const [pickedId, setPickedId] = useState<string | null>(null);
    const isStarted = pipeline.workspaceId !== null;
    const isMoving = pipeline.movingTo !== null;
    const current = clusters.find((entry) => entry.id === pipeline.clusterId);
    const target = clusters.find((entry) => entry.id === pickedId);
    const shown = pipeline.movingTo ?? pipeline.clusterId;
    const options = clusters.filter((entry) => entry.id === shown || entry.status !== 'offline').map((entry) => entry.id);
    const nameOf = (id: string): string => clusters.find((entry) => entry.id === id)?.name ?? 'Unknown machine';

    const run = async (clusterId: string) => {
        try{
            await move.run({ body: { clusterId } });
            toast(isStarted ? 'Moving the workspace. The pipeline stays paused until the copy is checked.' : 'Moved. The fleet starts it on the new machine.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    const choose = (clusterId: string) => {
        if(clusterId === pipeline.clusterId) return;
        if(isStarted) setPickedId(clusterId);
        else void run(clusterId);
    };

    const confirm = () => {
        const clusterId = pickedId;
        setPickedId(null);
        if(clusterId !== null) void run(clusterId);
    };

    return (
        <>
            <SelectField
                label='Machine'
                value={shown}
                options={options}
                labelOf={(id) => isMoving ? `Moving to ${nameOf(id)}` : nameOf(id)}
                isDisabled={isMoving || move.loading || (isStarted && !SETTLED.has(pipeline.status))}
                onChange={choose}
            />
            <ConfirmDialog
                isOpen={target !== undefined}
                title={`Move to ${target?.name ?? ''}?`}
                description={`The files are copied while the pipeline stays paused, then removed from ${current?.name ?? 'the old machine'}. Packages the agents installed inside the container are not copied, and a large workspace can take a while.`}
                confirmLabel='Move'
                onCancel={() => setPickedId(null)}
                onConfirm={confirm}
            />
        </>
    );
};

export default ClusterSelect;
