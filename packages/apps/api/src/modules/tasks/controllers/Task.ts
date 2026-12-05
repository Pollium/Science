import { CurrentLab } from '@/modules/labs/services/current-lab';
import TaskService from '@/modules/tasks/services/tasks';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { AddTaskInput } from '@science/contracts/tasks/domain';
import { taskRoutes } from '@science/contracts/tasks/routes';

export default class TaskController extends AuthenticatedController{
    #tasks = new TaskService();

    @Route(taskRoutes.list)
    list(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#tasks.listOf(labId, pipelineId);
    }

    @Route(taskRoutes.add)
    @Status(201)
    add(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @Body() input: AddTaskInput){
        return this.#tasks.request(labId, pipelineId, input);
    }
}
