import { createGateway, listGateways, statusOf } from '@/modules/gateways/services/gateways';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { GatewayInput } from '@science/contracts/gateways/domain';
import { gatewayRoutes } from '@science/contracts/gateways/routes';

export default class GatewayController extends AuthenticatedController{
    @Route(gatewayRoutes.list)
    list(@CurrentLab() labId: string){
        return listGateways(labId);
    }

    @Route(gatewayRoutes.create)
    @Status(201)
    create(@CurrentLab() labId: string, @Body() input: GatewayInput){
        return createGateway(labId, input);
    }

    @Route(gatewayRoutes.status)
    status(@CurrentLab() labId: string, @IdParam('id') id: string){
        return statusOf(labId, id);
    }
}
