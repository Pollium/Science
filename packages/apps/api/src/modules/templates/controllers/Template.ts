import { templateOf, templates } from '@/modules/templates/services/catalogue';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Param } from '@pollium/readable/http/params';
import { TemplateErrors } from '@science/contracts/templates/errors';
import { templateRoutes } from '@science/contracts/templates/routes';

export default class TemplateController extends AuthenticatedController{
    @Route(templateRoutes.list)
    list(){
        return templates;
    }

    @Route(templateRoutes.read)
    read(@Param('id') id: string){
        const template = templateOf(id);
        if(template === undefined) throw TemplateErrors.NotFound();

        return template;
    }
}
