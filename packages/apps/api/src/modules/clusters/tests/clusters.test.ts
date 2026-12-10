import ConnectToken from '@/modules/clusters/models/ConnectToken';
import { FACTS, clusterOf, signIn } from '@/modules/clusters/tests/support';
import Agent from '@/modules/agents/models/Agent';
import Pipeline from '@/modules/pipelines/models/Pipeline';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { expectError, request } from '@pollium/readable/testing/request';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { runnerRoutes } from '@science/contracts/runner/routes';
import { describe, expect, it } from 'vitest';

const PIPELINE_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e9f';

describe('clusters', () => {
    const ctx = useApp();

    it('lists the clusters of the caller\'s lab, offline until a runner calls in', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const mine = await clusterOf(ada.labId, null);
        await clusterOf(grace.labId, null);
        const listed = (await request(ctx.app, clusterRoutes.list, { headers: ada.headers })).data();

        expect(listed.map((cluster) => cluster.id)).toEqual([mine.id]);
        expect(listed[0].status).toBe('offline');
        expect(listed[0].host).toBe(FACTS.host);
    });

    it('reads a cluster with the workspaces on it', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, null);
        await Pipeline.create({ id: PIPELINE_ID, labId: ada.labId, kind: 'frontier', title: 'Stacking faults near melting', question: '', area: '', status: 'running', pausedFrom: null, stage: 'run', lanes: [], templateId: null, clusterId: cluster.id, gatewayId: cluster.id, movingTo: null, workspaceId: null, limits: { tokens: null, spendUsd: null, gpuHours: null }, checks: { question: true, everyFigure: true, draft: true }, project: null, chatId: null }).save();
        await Agent.create({ pipelineId: PIPELINE_ID, role: 'experimenter', name: 'Experimenter', model: 'm', status: 'working', task: 'Running MD at 1700 K', tokens: 0, lane: 0, row: 0 }).save();
        const workspace = await Workspace.create({ labId: ada.labId, pipelineId: PIPELINE_ID, clusterId: cluster.id, image: 'science-workspace:dev', path: '/srv/science/a', editorUrl: 'http://localhost:8443', cpuLimit: 4, memoryGb: 8, tools: [] }).save();
        const read = await request(ctx.app, clusterRoutes.read, { headers: ada.headers, params: { id: cluster.id } });

        expect(read.data().workloads).toEqual([expect.objectContaining({ workspaceId: workspace.id, title: 'Stacking faults near melting', stage: 'run', cpuLimit: 4, memoryGb: 8, memoryUsedGb: null, activity: { agent: 'Experimenter', task: 'Running MD at 1700 K' } })]);
    });

    it('hides a cluster from another lab', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const cluster = await clusterOf(ada.labId, null);

        expectError(await request(ctx.app, clusterRoutes.read, { headers: grace.headers, params: { id: cluster.id } }), 404, 'Cluster::NotFound');
        expectError(await request(ctx.app, clusterRoutes.remove, { headers: grace.headers, params: { id: cluster.id } }), 404, 'Cluster::NotFound');
    });

    it('renames a cluster, trimming the name and refusing an empty one', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const cluster = await clusterOf(ada.labId, null);
        const renamed = await request(ctx.app, clusterRoutes.rename, { headers: ada.headers, params: { id: cluster.id }, body: { name: '  Cold room  ' } });

        expect(renamed.data().name).toBe('Cold room');
        expect((await request(ctx.app, clusterRoutes.read, { headers: ada.headers, params: { id: cluster.id } })).data().name).toBe('Cold room');
        expectError(await request(ctx.app, clusterRoutes.rename, { headers: ada.headers, params: { id: cluster.id }, body: { name: '   ' } }), 400, 'Cluster::InvalidName');
        expectError(await request(ctx.app, clusterRoutes.rename, { headers: grace.headers, params: { id: cluster.id }, body: { name: 'Mine now' } }), 404, 'Cluster::NotFound');
    });

    it('removes a cluster that runs no workspace', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, null);
        const removed = await request(ctx.app, clusterRoutes.remove, { headers: ada.headers, params: { id: cluster.id } });

        expect(removed.status).toBe(204);
        expectError(await request(ctx.app, clusterRoutes.read, { headers: ada.headers, params: { id: cluster.id } }), 404, 'Cluster::NotFound');
    });

    it('keeps a cluster that still runs a workspace', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, null);
        await Workspace.create({ labId: ada.labId, pipelineId: PIPELINE_ID, clusterId: cluster.id, image: 'science-workspace:dev', path: '/srv/science/a', editorUrl: 'http://localhost:8443', cpuLimit: 4, memoryGb: 8, tools: [] }).save();

        expectError(await request(ctx.app, clusterRoutes.remove, { headers: ada.headers, params: { id: cluster.id } }), 409, 'Cluster::InUse');
    });

    it('refuses a caller without a session', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, null);

        expectError(await request(ctx.app, clusterRoutes.list), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, clusterRoutes.read, { params: { id: cluster.id } }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, clusterRoutes.remove, { params: { id: cluster.id } }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, clusterRoutes.connect), 401, 'Auth::Unauthorized');
    });
});

describe('connect tokens', () => {
    const ctx = useApp();

    it('answers the connect command with a fresh single-use token', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const issued = await request(ctx.app, clusterRoutes.connect, { headers: ada.headers });
        const grant = issued.data();

        expect(issued.status).toBe(201);
        expect(grant.token).toMatch(/^sct_/);
        expect(grant.commands.linux).toBe(`curl -fsSL https://science.pollium.io/connect | sh -s -- ${grant.token}`);
        expect(grant.commands.windows).toContain(`$env:SCIENCE_TOKEN="${grant.token}"`);
        expect(grant.commands.docker).toContain(grant.token);
        expect(Date.parse(grant.expiresAt) - Date.now()).toBeGreaterThan(29 * 60_000);
    });

    it('trades the token for a credential once, and shows the machine that called in', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grant = (await request(ctx.app, clusterRoutes.connect, { headers: ada.headers })).data();
        const waiting = (await request(ctx.app, clusterRoutes.connection, { headers: ada.headers, params: { id: grant.id } })).data();
        const exchanged = await request(ctx.app, runnerRoutes.exchange, { body: { token: grant.token, facts: FACTS } });
        const called = (await request(ctx.app, clusterRoutes.connection, { headers: ada.headers, params: { id: grant.id } })).data();

        expect(waiting.cluster).toBeNull();
        expect(exchanged.status).toBe(201);
        expect(exchanged.data().credential).toMatch(/^scr_/);
        expect(called.cluster?.id).toBe(exchanged.data().clusterId);
        expect(called.cluster?.name).toBe(FACTS.host);
        expect(called.cluster?.cores).toBe(FACTS.cores);
        expectError(await request(ctx.app, runnerRoutes.exchange, { body: { token: grant.token, facts: FACTS } }), 401, 'Cluster::InvalidToken');
    });

    it('refuses an expired token', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grant = (await request(ctx.app, clusterRoutes.connect, { headers: ada.headers })).data();
        await ConnectToken.update({ id: grant.id }, { expiresAt: new Date(Date.now() - 1) });

        expectError(await request(ctx.app, runnerRoutes.exchange, { body: { token: grant.token, facts: FACTS } }), 401, 'Cluster::InvalidToken');
    });

    it('refuses a token nobody issued', async () => {
        expectError(await request(ctx.app, runnerRoutes.exchange, { body: { token: 'sct_made-up', facts: FACTS } }), 401, 'Cluster::InvalidToken');
    });

    it('keeps a lab\'s token from another lab', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const grant = (await request(ctx.app, clusterRoutes.connect, { headers: ada.headers })).data();

        expectError(await request(ctx.app, clusterRoutes.connection, { headers: grace.headers, params: { id: grant.id } }), 404, 'Cluster::TokenNotFound');
        expectError(await request(ctx.app, clusterRoutes.connection, { params: { id: grant.id } }), 401, 'Auth::Unauthorized');
    });
});
