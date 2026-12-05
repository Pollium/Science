import { CurrentLab } from '@/modules/labs/services/current-lab';
import { makeDefault, templateFor, templatesOf } from '@/modules/templates/services/lab-templates';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Param } from '@pollium/readable/http/params';
import { templateRoutes } from '@science/contracts/templates/routes';

export default class TemplateController extends AuthenticatedController{
    @Route(templateRoutes.list)
    list(@CurrentLab() labId: string){
        return templatesOf(labId);
    }

    @Route(templateRoutes.read)
    read(@CurrentLab() labId: string, @Param('id') id: string){
        return templateFor(labId, id);
    }

    @Route(templateRoutes.makeDefault)
    makeDefault(@CurrentLab() labId: string, @Param('id') id: string){
        return makeDefault(labId, id);
    }
}
