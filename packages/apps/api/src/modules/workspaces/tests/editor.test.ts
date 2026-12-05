import { clusterOf, fakeRunner, runnerUrl, signIn, SignedIn } from '@/modules/clusters/tests/support';
import Workspace from '@/modules/workspaces/models/Workspace';
import { EDITOR_TTL_MS, editorCookieOf } from '@/modules/workspaces/services/editor-grant';
import { useApp } from '@tests/app';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { expectError, request } from '@pollium/readable/testing/request';
import { labRoutes } from '@science/contracts/labs/routes';
import { TunnelSpec } from '@science/contracts/runner/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';
import { connect } from 'node:net';
import typia from 'typia';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Reply = (request: string, send: (text: string) => void, close: () => void) => void;

const CREDENTIAL = 'scr_editor-runner';
const PIPELINE_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e9f';
const DIRECTORY = '/srv/science/ptm-thermal';
const HEAD_END = '\r\n\r\n';
const PAGE = 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 15\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n<html>VS</html>';
const SWITCHED = 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n';

const isTunnel = typia.createIs<TunnelSpec>();
const isTarget = typia.createIs<{ tunnelId: string }>();

const cookieOf = (setCookie: unknown): string => String(setCookie).split(';')[0] ?? '';

describe('the editor tunnel', () => {
    const ctx = useApp();
    const runners: GatewayClient[] = [];
    let url = '';
    let port = 0;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
        port = Number(new URL(url).port);
    });

    afterEach(() => {
        for(const runner of runners.splice(0)) runner.close();
    });

    const setUp = async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const workspace = await Workspace.create({ labId: ada.labId, pipelineId: PIPELINE_ID, clusterId: cluster.id, image: 'science-workspace:dev', path: DIRECTORY, editorUrl: '', cpuLimit: 8, memoryGb: 16, tools: [] }).save();

        return { ada, grace, workspace, params: { id: workspace.id } };
    };

    const editorRunner = async (reply: Reply) => {
        const starts: unknown[] = [];
        const tunnels: TunnelSpec[] = [];
        const requests: string[] = [];
        const replied = new Set<string>();
        const runner = await fakeRunner(url, CREDENTIAL, {
            'workspace.start': (data: unknown) => {
                starts.push(data);

                return { name: 'science-terminals-w', state: 'running' };
            }
        });
        runners.push(runner);
        const received = new Map<string, string>();
        runner.answer('tunnel.open', (data: unknown) => {
            if(!isTunnel(data)) throw new Error('not a tunnel');
            tunnels.push(data);
            received.set(data.tunnelId, '');

            return { tunnelId: data.tunnelId };
        });
        runner.on('tunnel.data', (data, bytes) => {
            if(!isTarget(data)) return;
            const { tunnelId } = data;
            const text = `${received.get(tunnelId) ?? ''}${new TextDecoder().decode(bytes)}`;
            received.set(tunnelId, text);
            if(!text.includes(HEAD_END) || replied.has(tunnelId)) return;
            replied.add(tunnelId);
            requests.push(text);
            reply(text, (answer) => runner.send('tunnel.data', { tunnelId }, { bytes: new TextEncoder().encode(answer) }), () => runner.send('tunnel.close', { tunnelId }));
        });

        return { starts, tunnels, requests };
    };

    const opened = (signedIn: SignedIn, id: string) => ctx.app.inject({ method: workspaceRoutes.openEditor.method, url: workspaceRoutes.openEditor.path.replace(':id', id), headers: signedIn.headers });

    const openEditor = async (signedIn: SignedIn, id: string): Promise<string> => cookieOf((await opened(signedIn, id)).headers['set-cookie']);

    it('opens an editor session that starts the container and sets a cookie for the editor path alone', async () => {
        const { ada, grace, workspace, params } = await setUp();
        const asked = await editorRunner(() => undefined);
        const session = await opened(ada, params.id);

        expect(session.statusCode).toBe(200);
        expect(Date.parse(session.json().data.expiresAt) - Date.now()).toBeGreaterThan(EDITOR_TTL_MS - 60_000);
        expect(String(session.headers['set-cookie'])).toMatch(new RegExp(`^science_editor=[^;]+; Path=/api/workspaces/${workspace.id}/editor; Max-Age=\\d+; HttpOnly; SameSite=Strict$`));
        expect(asked.starts).toEqual([{ workspaceId: workspace.id, directory: DIRECTORY, image: 'science-workspace:dev', cpuLimit: 8, memoryGb: 16 }]);
        expectError(await request(ctx.app, workspaceRoutes.openEditor, { headers: grace.headers, params }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.openEditor, { params }), 401, 'Auth::Unauthorized');
    });

    it('forwards a request to code-server through the runner and answers with its response', async () => {
        const { ada, workspace, params } = await setUp();
        const asked = await editorRunner((_, send, close) => {
            send(PAGE);
            close();
        });
        const cookie = await openEditor(ada, params.id);
        const answered = await ctx.app.inject({ method: 'GET', url: `/workspaces/${workspace.id}/editor/static/main.js?v=1`, headers: { cookie: `theme=dark; ${cookie}` } });

        expect(answered.statusCode).toBe(200);
        expect(answered.body).toBe('<html>VS</html>');
        expect(answered.headers['content-type']).toBe('text/html');
        expect(answered.headers['cache-control']).toBe('no-cache');
        expect(asked.tunnels).toEqual([{ workspaceId: workspace.id, tunnelId: asked.tunnels[0]?.tunnelId }]);
        const [head = ''] = asked.requests;
        expect(head.split('\r\n')[0]).toBe('GET /static/main.js?v=1 HTTP/1.1');
        expect(head).toContain('Host: localhost:8443');
        expect(head).toContain('Cookie: theme=dark');
        expect(head).toContain('Connection: close');
        expect(head).not.toContain('science_editor');
        expect(head.toLowerCase()).not.toContain('origin:');
    });

    it('refuses the editor without a valid cookie for this workspace and its lab, or from another origin', async () => {
        const { ada, grace, workspace, params } = await setUp();
        await editorRunner((_, send, close) => {
            send(PAGE);
            close();
        });
        const cookie = await openEditor(ada, params.id);
        const other = await Workspace.create({ labId: ada.labId, pipelineId: PIPELINE_ID, clusterId: workspace.clusterId, image: 'science-workspace:dev', path: DIRECTORY, editorUrl: '', cpuLimit: 1, memoryGb: 1, tools: [] }).save();
        const graceId = (await request(ctx.app, labRoutes.me, { headers: grace.headers })).data().researcher.id;
        const stranger = cookieOf(editorCookieOf({ workspaceId: workspace.id, researcherId: graceId, expiresAt: Date.now() + EDITOR_TTL_MS }, false));
        const expired = cookieOf(editorCookieOf({ workspaceId: workspace.id, researcherId: graceId, expiresAt: Date.now() - 1 }, false));
        const editor = (id: string, headers: Record<string, string>) => ctx.app.inject({ method: 'GET', url: `/workspaces/${id}/editor/`, headers });

        expect(JSON.parse((await editor(workspace.id, {})).body)).toEqual({ error: 'Workspace::EditorClosed' });
        expect((await editor(other.id, { cookie })).statusCode).toBe(401);
        expect((await editor(workspace.id, { cookie: `${cookie.slice(0, -2)}xx` })).statusCode).toBe(401);
        expect((await editor(workspace.id, { cookie: stranger })).statusCode).toBe(401);
        expect((await editor(workspace.id, { cookie: expired })).statusCode).toBe(401);
        expect(JSON.parse((await editor(workspace.id, { cookie, origin: 'http://elsewhere.test' })).body)).toEqual({ error: 'Workspace::ForeignOrigin' });
        expect((await editor(workspace.id, { cookie, host: 'science.test', origin: 'http://science.test' })).statusCode).toBe(200);
    });

    it('carries a websocket upgrade to code-server and its answer back as bytes', async () => {
        const { ada, workspace, params } = await setUp();
        const asked = await editorRunner((head, send) => {
            if(head.startsWith('GET /stable-1')) send(SWITCHED);
        });
        const cookie = await openEditor(ada, params.id);
        const socket = connect(port, '127.0.0.1');
        let heard = '';
        socket.on('data', (chunk) => {
            heard += chunk.toString();
        });
        socket.write(`GET /workspaces/${workspace.id}/editor/stable-1?reconnectionToken=r HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nCookie: ${cookie}\r\n\r\n`);

        await vi.waitFor(() => expect(heard).toBe(SWITCHED));
        const [head = ''] = asked.requests;
        expect(head).toContain('Connection: Upgrade');
        expect(head).toContain('Upgrade: websocket');
        expect(head).toContain('Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==');
        socket.destroy();
    });
});
