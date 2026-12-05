import { assignModel, roleModelsOf } from '@/modules/gateways/services/role-models';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body } from '@pollium/readable/http/params';
import { RoleModel } from '@science/contracts/gateways/domain';
import { gatewayRoutes } from '@science/contracts/gateways/routes';

export default class RoleModelController extends AuthenticatedController{
    @Route(gatewayRoutes.roleModels)
    list(@CurrentLab() labId: string){
        return roleModelsOf(labId);
    }

    @Route(gatewayRoutes.assignModel)
    assign(@CurrentLab() labId: string, @Body() input: RoleModel){
        return assignModel(labId, input);
    }
}
