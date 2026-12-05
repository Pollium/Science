import { CurrentLab } from '@/modules/labs/services/current-lab';
import WorkspaceService from '@/modules/workspaces/services/workspaces';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body, IdParam, Query } from '@pollium/readable/http/params';
import { FileQuery, FileText, RewriteRequest } from '@science/contracts/workspaces/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';

const MEGABYTE = 1024 * 1024;
const FILE_LIMIT = 2 * MEGABYTE;
const REWRITE_LIMIT = 4 * MEGABYTE;

export default class WorkspaceController extends AuthenticatedController{
    #workspaces = new WorkspaceService();

    @Route(workspaceRoutes.read)
    read(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.read(labId, id);
    }

    @Route(workspaceRoutes.files)
    files(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#workspaces.files(labId, id);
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
}
