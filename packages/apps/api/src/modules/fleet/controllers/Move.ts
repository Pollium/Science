import { requestMove } from '@/modules/fleet/services/moves';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { MoveInput } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';

export default class MoveController extends AuthenticatedController{
    @Route(pipelineRoutes.move)
    move(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @Body() input: MoveInput){
        return requestMove(labId, pipelineId, input.clusterId);
    }
}
