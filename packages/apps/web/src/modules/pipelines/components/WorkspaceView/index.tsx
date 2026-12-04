import { Workspace } from '@science/contracts/workspaces/domain';

const WorkspaceView = ({ workspace }: { workspace: Workspace }) => (
    <iframe title={`Workspace of ${workspace.pipelineId}`} src={workspace.editorUrl} className='min-h-[30rem] min-w-0 flex-1 border-0 bg-[#1f1f1f]' allow='clipboard-read; clipboard-write' />
);

export default WorkspaceView;
