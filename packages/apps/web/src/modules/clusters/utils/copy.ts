import { copyFor } from '@pollium/readable-react/errors/copy';
import { ClusterErrors } from '@science/contracts/clusters/errors';

export const clusterCopy = copyFor(ClusterErrors, {
    NotFound: 'This machine is no longer connected to the lab.',
    InUse: 'Move the workspaces off this machine before you remove it.',
    TokenNotFound: 'That connect token is gone. Close this and connect again.',
    InvalidToken: 'That connect token has been used or has expired.',
    InvalidCredential: 'This machine has to be connected again.'
});
