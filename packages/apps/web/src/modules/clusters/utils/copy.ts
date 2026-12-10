import { copyFor } from '@pollium/readable-react/errors/copy';
import { ClusterErrors } from '@science/contracts/clusters/errors';

export const clusterCopy = copyFor(ClusterErrors, {
    NotFound: 'This machine is no longer connected to the lab.',
    InUse: 'Move the workspaces off this machine before you delete it.',
    InvalidName: 'A machine needs a name of at most 120 characters.',
    TokenNotFound: 'That connect token is gone. Close this and connect again.',
    InvalidToken: 'That connect token has been used or has expired.',
    InvalidCredential: 'This machine has to be connected again.'
});
