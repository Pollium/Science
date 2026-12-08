import { CurrentLab } from '@/modules/labs/services/current-lab';
import EditorService from '@/modules/workspaces/services/editor';
import WorkspaceService from '@/modules/workspaces/services/workspaces';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { Route } from '@pollium/readable/http/Controller';
import { Body, IdParam, Query, Reply } from '@pollium/readable/http/params';
import { FileQuery, FileText, FolderQuery, RewriteRequest } from '@science/contracts/workspaces/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';
import type { FastifyReply } from 'fastify';

const MEGABYTE = 1024 * 1024;
const FILE_LIMIT = 2 * MEGABYTE;
const REWRITE_LIMIT = 4 * MEGABYTE;

export default class WorkspaceController extends AuthenticatedController{
    #workspaces = new WorkspaceService();
    #editor = new EditorService();

    @Route(workspaceRoutes.read)
    read(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.read(labId, id);
    }

    @Route(workspaceRoutes.files)
    files(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.files(labId, id);
    }

    @Route(workspaceRoutes.entries)
    entries(@CurrentLab() labId: string, @IdParam('id') id: string, @Query() query: FolderQuery){
        return this.#workspaces.entries(labId, id, query.folder);
    }

    @Route(workspaceRoutes.file)
    file(@CurrentLab() labId: string, @IdParam('id') id: string, @Query() query: FileQuery){
        return this.#workspaces.file(labId, id, query.path);
    }

    @Route(workspaceRoutes.writeFile, { bodyLimit: FILE_LIMIT })
    writeFile(@CurrentLab() labId: string, @IdParam('id') id: string, @Query() query: FileQuery, @Body() input: FileText){
        return this.#workspaces.write(labId, id, query.path, input.text);
    }

    @Route(workspaceRoutes.compile)
    compile(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.compile(labId, id);
    }

    @Route(workspaceRoutes.pdf)
    pdf(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.pdf(labId, id);
    }

    @Route(workspaceRoutes.rewrite, { bodyLimit: REWRITE_LIMIT })
    rewrite(@CurrentLab() labId: string, @IdParam('id') id: string, @Body() input: RewriteRequest){
        return this.#workspaces.rewrite(labId, id, input);
    }

    @Route(workspaceRoutes.openEditor)
    async openEditor(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string, @Reply() reply: FastifyReply){
        const { session, cookie } = await this.#editor.open(labId, researcherId, id, reply.request.protocol === 'https');
        reply.header('Set-Cookie', cookie);

        return session;
    }
}
