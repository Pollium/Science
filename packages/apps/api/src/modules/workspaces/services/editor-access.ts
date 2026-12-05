import LabService from '@/modules/labs/services/labs';
import Workspace from '@/modules/workspaces/models/Workspace';
import EditorService from '@/modules/workspaces/services/editor';
import { editorGrantIn } from '@/modules/workspaces/services/editor-grant';
import { MiddlewareFn } from '@pollium/readable/http/middleware';
import { createParamDecorator, parseId } from '@pollium/readable/http/params';
import { WorkspaceErrors } from '@science/contracts/workspaces/errors';
import { FastifyRequest } from 'fastify';

const WEBSOCKET = 'websocket';

const granted = new WeakMap<FastifyRequest, Workspace>();

const idOf = ({ params }: FastifyRequest): string => parseId(typeof params === 'object' && params !== null && 'id' in params ? params.id : undefined);

const isSameOrigin = (req: FastifyRequest): boolean => {
    const { origin } = req.headers;
    if(origin === undefined) return true;

    return URL.canParse(origin) && new URL(origin).host === req.host;
};

const grantedOf = (req: FastifyRequest): Workspace => {
    const workspace = granted.get(req);
    if(workspace === undefined) throw WorkspaceErrors.EditorClosed();

    return workspace;
};

export const EditorRoute: MiddlewareFn = async (req) => {
    if(!isSameOrigin(req)) throw WorkspaceErrors.ForeignOrigin();
    const id = idOf(req);
    const grant = editorGrantIn(req.headers.cookie, id, Date.now());
    if(grant === null) throw WorkspaceErrors.EditorClosed();
    const workspace = await Workspace.findOneBy({ id });
    if(workspace === null || await new LabService().labOf(grant.researcherId) !== workspace.labId) throw WorkspaceErrors.EditorClosed();
    granted.set(req, workspace);
};

export const EditorUpgrade: MiddlewareFn = async (req, reply) => {
    if(req.headers.upgrade?.toLowerCase() !== WEBSOCKET) return;
    reply.hijack();
    await new EditorService().upgrade(grantedOf(req), req);
};

export const EditorWorkspace = (): ParameterDecorator => createParamDecorator((req) => grantedOf(req));
