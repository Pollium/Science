import Cluster from '@/modules/clusters/models/Cluster';
import ConnectToken from '@/modules/clusters/models/ConnectToken';
import ClusterService from '@/modules/clusters/services/clusters';
import { hashOf, newConnectToken, newCredential } from '@/modules/clusters/services/secrets';
import { findOrThrow } from '@pollium/readable/database/queries';
import { ConnectGrant, ConnectMethod, ConnectState } from '@science/contracts/clusters/domain';
import { ClusterErrors } from '@science/contracts/clusters/errors';
import { ConnectExchange, RunnerCredential } from '@science/contracts/runner/domain';

const TOKEN_TTL_MS = 30 * 60_000;
const CONNECT_HOST = 'https://science.pollium.io';
const RUNNER_IMAGE = 'ghcr.io/pollium/science-runner';

export const commandsOf = (token: string): Record<ConnectMethod, string> => {
    const shell = `curl -fsSL ${CONNECT_HOST}/connect | sh -s -- ${token}`;

    return {
        linux: shell,
        macos: shell,
        windows: `$env:SCIENCE_TOKEN="${token}"; irm ${CONNECT_HOST}/connect.ps1 | iex`,
        docker: `docker run -d --name science-runner --restart unless-stopped -v /var/run/docker.sock:/var/run/docker.sock ${RUNNER_IMAGE} ${token}`
    };
};

export default class ConnectService{
    #clusters = new ClusterService();

    async issue(labId: string): Promise<ConnectGrant>{
        const token = newConnectToken();
        const grant = await ConnectToken.create({ labId, tokenHash: hashOf(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS), isUsed: false, clusterId: null }).save();

        return { id: grant.id, token, expiresAt: grant.expiresAt.toISOString(), commands: commandsOf(token) };
    }

    async state(labId: string, id: string): Promise<ConnectState>{
        const grant = await findOrThrow(ConnectToken, { id, labId }, ClusterErrors.TokenNotFound);
        const cluster = grant.clusterId === null ? null : await this.#clusters.read(labId, grant.clusterId);

        return { id: grant.id, expiresAt: grant.expiresAt.toISOString(), cluster };
    }

    async exchange({ token, facts }: ConnectExchange): Promise<RunnerCredential>{
        const grant = await ConnectToken.findOneBy({ tokenHash: hashOf(token) });
        if(grant === null || grant.expiresAt.getTime() <= Date.now()) throw ClusterErrors.InvalidToken();
        const claimed = await ConnectToken.update({ id: grant.id, isUsed: false }, { isUsed: true });
        if(claimed.affected !== 1) throw ClusterErrors.InvalidToken();
        const credential = newCredential();
        const now = new Date();
        const cluster = await Cluster.create({ ...facts, labId: grant.labId, name: facts.host, load: 0, isConnected: false, connectedAt: now, lastSeenAt: now, credentialHash: hashOf(credential) }).save();
        await ConnectToken.update({ id: grant.id }, { clusterId: cluster.id });

        return { clusterId: cluster.id, credential };
    }
}
