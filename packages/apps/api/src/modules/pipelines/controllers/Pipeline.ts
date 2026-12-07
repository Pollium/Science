import { CurrentLab } from '@/modules/labs/services/current-lab';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { AutopilotInput, CreatePipelineInput } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';

export default class PipelineController extends AuthenticatedController{
    #pipelines = new PipelineService();

    @Route(pipelineRoutes.list)
    list(@CurrentLab() labId: string){
        return this.#pipelines.list(labId);
    }

    @Route(pipelineRoutes.read)
    read(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#pipelines.read(labId, pipelineId);
    }

    @Route(pipelineRoutes.create)
    @Status(201)
    create(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @Body() input: CreatePipelineInput){
        return this.#pipelines.create(labId, researcherId, input);
    }

    @Route(pipelineRoutes.pause)
    pause(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#pipelines.pause(labId, pipelineId);
    }

    @Route(pipelineRoutes.resume)
    resume(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#pipelines.resume(labId, pipelineId);
    }

    @Route(pipelineRoutes.autopilot)
    autopilot(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @Body() input: AutopilotInput){
        return this.#pipelines.setAutopilot(labId, pipelineId, input.autopilot);
    }

    @Route(pipelineRoutes.remove)
    remove(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#pipelines.remove(labId, pipelineId);
    }
}
