import { CurrentLab } from '@/modules/labs/services/current-lab';
import ProjectService from '@/modules/projects/services/projects';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route, Status } from '@pollium/readable/http/Controller';
import { UploadedFile } from '@pollium/readable/http/params';
import { ARCHIVE_BYTES } from '@science/contracts/projects/limits';
import { PROJECT_FIELD, projectRoutes } from '@science/contracts/projects/routes';

export default class ProjectController extends AuthenticatedController{
    #projects = new ProjectService();

    @Route(projectRoutes.upload)
    @Status(201)
    upload(@CurrentLab() labId: string, @UploadedFile({ field: PROJECT_FIELD, maxBytes: ARCHIVE_BYTES }) archive: UploadedFile){
        return this.#projects.upload(labId, archive);
    }
}
