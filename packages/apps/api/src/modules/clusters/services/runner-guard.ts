import Cluster from '@/modules/clusters/models/Cluster';
import { hashOf } from '@/modules/clusters/services/secrets';
import { socketToken } from '@pollium/readable/auth/authentication';
import { MiddlewareFn } from '@pollium/readable/http/middleware';
import { ClusterErrors } from '@science/contracts/clusters/errors';

export const RunnerCredentialRoute: MiddlewareFn = async (req) => {
    const credential = socketToken(req);
    if(credential === undefined) throw ClusterErrors.InvalidCredential();
    const credentialHash = hashOf(credential);
    if(!await Cluster.existsBy({ credentialHash })) throw ClusterErrors.InvalidCredential();
    req.principal = { userId: credentialHash };
};
