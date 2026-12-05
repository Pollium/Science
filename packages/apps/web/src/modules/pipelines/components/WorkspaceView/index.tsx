import Empty from '@/shared/components/Empty';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Workspace } from '@science/contracts/workspaces/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';

const FRAME = 'min-h-[30rem] min-w-0 flex-1 border-0 bg-[#1f1f1f]';

const WorkspaceView = ({ workspace }: { workspace: Workspace }) => {
    const session = useQuery(workspaceRoutes.openEditor, { path: { id: workspace.id } }, { fresh: true });

    if(session.error !== undefined) return <Empty>The workspace did not answer.</Empty>;
    if(session.data === null) return <div className={FRAME} />;

    return <iframe title={`Workspace of ${workspace.pipelineId}`} src={workspace.editorUrl} className={FRAME} allow='clipboard-read; clipboard-write' />;
};

export default WorkspaceView;
