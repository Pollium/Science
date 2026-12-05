import Workspace from '@/modules/workspaces/models/Workspace';
import EditorService from '@/modules/workspaces/services/editor';
import { EditorRoute, EditorUpgrade, EditorWorkspace } from '@/modules/workspaces/services/editor-access';
import BaseController, { Route } from '@pollium/readable/http/Controller';
import { Middleware } from '@pollium/readable/http/middleware';
import { Body, Req } from '@pollium/readable/http/params';
import type { FastifyRequest } from 'fastify';
import { Readable } from 'node:stream';

const EDITOR_PATH = '/:id/editor/*';

@Middleware(EditorRoute, EditorUpgrade)
export default class EditorController extends BaseController{
    #editor = new EditorService();

    @Route(EDITOR_PATH, { method: 'GET', body: 'stream' })
    @Route(EDITOR_PATH, { method: 'POST', body: 'stream' })
    forward(@EditorWorkspace() workspace: Workspace, @Req() req: FastifyRequest, @Body() body: Readable){
        return this.#editor.forward(workspace, req, body);
    }
}
