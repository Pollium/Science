import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { runnerTunnels } from '@/modules/clusters/services/runner-tunnels';
import Workspace from '@/modules/workspaces/models/Workspace';
import { EDITOR_TTL_MS, editorCookieOf, withoutEditorCookie } from '@/modules/workspaces/services/editor-grant';
import { specOf } from '@/modules/workspaces/services/workspaces';
import { findOrThrow } from '@pollium/readable/database/queries';
import { RawHeaders, RawResponse } from '@pollium/readable/http/responses';
import { EditorSession } from '@science/contracts/workspaces/domain';
import { WorkspaceErrors } from '@science/contracts/workspaces/errors';
import { FastifyRequest } from 'fastify';
import { ClientRequest, IncomingHttpHeaders, IncomingMessage, request } from 'node:http';
import { Readable, pipeline } from 'node:stream';

type HeaderPair = [string, string];

export interface OpenedEditor{
    session: EditorSession;
    cookie: string;
}

const EDITOR_HOST = 'localhost:8443';
const OCTET_STREAM = 'application/octet-stream';
const BAD_GATEWAY = 502;
const BAD_GATEWAY_HEAD = 'HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\nContent-Length: 0\r\n\r\n';
const EDITOR_PREFIX = /^\/workspaces\/[^/]+\/editor/;
const HOP_BY_HOP = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const NOT_FORWARDED = new Set([...HOP_BY_HOP, 'host', 'origin', 'cookie', 'authorization']);
const NOT_ANSWERED = new Set([...HOP_BY_HOP, 'content-type']);
const UPGRADE_HEADERS = new Set(['connection', 'upgrade']);

const upstreamPathOf = (url: string): string => url.replace(EDITOR_PREFIX, '') || '/';

const pairsOf = (rawHeaders: string[]): HeaderPair[] => rawHeaders.flatMap((value, index): HeaderPair[] => index % 2 === 0 ? [[value, rawHeaders[index + 1] ?? '']] : []);

const forwardedOf = (req: FastifyRequest, isUpgrade: boolean): HeaderPair[] => {
    const kept = pairsOf(req.raw.rawHeaders).filter(([name]) => {
        const lower = name.toLowerCase();

        return !NOT_FORWARDED.has(lower) || (isUpgrade && UPGRADE_HEADERS.has(lower));
    });
    const cookies = withoutEditorCookie(req.headers.cookie ?? '');
    const cookie: HeaderPair[] = cookies === '' ? [] : [['Cookie', cookies]];

    return [['Host', EDITOR_HOST], ...kept, ...cookie];
};

const answeredOf = (headers: IncomingHttpHeaders): RawHeaders => Object.fromEntries(Object.entries(headers).flatMap(([name, value]) => value === undefined || NOT_ANSWERED.has(name) ? [] : [[name, value]]));

const responseOf = (outgoing: ClientRequest, body: Readable): Promise<IncomingMessage> => new Promise((resolve, reject) => {
    outgoing.once('response', resolve);
    outgoing.once('error', () => reject(WorkspaceErrors.EditorUnreachable()));
    body.pipe(outgoing);
});

const upgradeHeadOf = (req: FastifyRequest): string => [`${req.method} ${upstreamPathOf(req.url)} HTTP/1.1`, ...forwardedOf(req, true).map(([name, value]) => `${name}: ${value}`), '', ''].join('\r\n');

export default class EditorService{
    async open(labId: string, researcherId: string, id: string, isSecure: boolean): Promise<OpenedEditor>{
        const workspace = await findOrThrow(Workspace, { id, labId }, WorkspaceErrors.NotFound);
        await runnerHub.call(workspace.clusterId, { type: 'workspace.start', ...specOf(workspace) });
        const expiresAt = Date.now() + EDITOR_TTL_MS;

        return { session: { expiresAt: new Date(expiresAt).toISOString() }, cookie: editorCookieOf({ workspaceId: id, researcherId, expiresAt }, isSecure) };
    }

    async forward(workspace: Workspace, req: FastifyRequest, body: Readable): Promise<RawResponse>{
        const tunnel = await runnerTunnels.open(workspace.clusterId, workspace.id);
        const headers: HeaderPair[] = [...forwardedOf(req, false), ['Connection', 'close']];
        const outgoing = request({ createConnection: () => tunnel, method: req.method, path: upstreamPathOf(req.url), headers: headers.flat() });
        const upstream = await responseOf(outgoing, body);

        return new RawResponse(upstream, upstream.headers['content-type'] ?? OCTET_STREAM, upstream.statusCode ?? BAD_GATEWAY, answeredOf(upstream.headers));
    }

    async upgrade(workspace: Workspace, req: FastifyRequest){
        const { socket } = req.raw;
        try{
            const tunnel = await runnerTunnels.open(workspace.clusterId, workspace.id);
            tunnel.write(upgradeHeadOf(req));
            pipeline(socket, tunnel, socket, () => socket.destroy());
        }catch{
            socket.end(BAD_GATEWAY_HEAD);
        }
    }
}
