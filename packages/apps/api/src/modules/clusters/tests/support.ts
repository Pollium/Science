import Cluster from '@/modules/clusters/models/Cluster';
import { hashOf } from '@/modules/clusters/services/secrets';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { request } from '@pollium/readable/testing/request';
import { MachineFacts } from '@science/contracts/clusters/domain';
import { labRoutes } from '@science/contracts/labs/routes';
import { runnerGateway } from '@science/contracts/runner/routes';
import { FastifyInstance } from 'fastify';

export interface SignedIn{
    labId: string;
    headers: Record<string, string>;
}

export const FACTS: MachineFacts = {
    host: 'lab-laptop',
    os: 'linux',
    osVersion: 'Ubuntu 24.04',
    cores: 16,
    memoryGb: 32,
    diskGb: 1_000,
    gpus: [],
    runtime: 'Docker 29.5'
};

export const signIn = async (app: FastifyInstance, email: string): Promise<SignedIn> => {
    const { token } = (await request(app, labRoutes.signIn, { body: { email, name: 'Ada' } })).data();
    const headers = { authorization: `Bearer ${token}` };
    const me = (await request(app, labRoutes.me, { headers })).data();

    return { labId: me.lab.id, headers };
};

export const clusterOf = (labId: string, credential: string | null): Promise<Cluster> => {
    const now = new Date();

    return Cluster.create({ ...FACTS, labId, name: 'Office workstation', load: 0, isConnected: false, connectedAt: now, lastSeenAt: now, credentialHash: credential === null ? null : hashOf(credential) }).save();
};

export const runnerUrl = async (app: FastifyInstance): Promise<string> => {
    await app.listen({ port: 0, host: '127.0.0.1' });
    const address = app.server.address();
    if(address === null || typeof address === 'string') throw new Error('The test app is not listening on a port');

    return `ws://127.0.0.1:${address.port}${runnerGateway.channel}`;
};

const opened = (client: GatewayClient): Promise<GatewayClient> => new Promise((resolve, reject) => {
    client.onError((code) => reject(new Error(code)));
    client.onStatus((status) => {
        if(status === 'open') resolve(client);
    });
});

export const fakeRunner = (url: string, credential: string, answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown>): Promise<GatewayClient> => {
    const client = new GatewayClient(url, { token: credential });
    for(const [type, answer] of Object.entries(answers)) client.answer(type, answer);

    return opened(client);
};
