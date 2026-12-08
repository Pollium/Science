import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import { deliver } from '@/modules/fleet/services/inbox';
import { Tool, ToolContext, toolOf } from '@/modules/fleet/services/tools/tool';
import { pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineTaskModel from '@/modules/tasks/models/PipelineTask';
import TaskService from '@/modules/tasks/services/tasks';
import { TaskState } from '@science/contracts/tasks/domain';
import typia, { tags } from 'typia';
import { In } from 'typeorm';

type TaskNumber = number & tags.Type<'uint32'> & tags.Minimum<1>;

interface AddArgs{
    title: string;
    owner: string | null;
}

interface TaskArgs{
    task: TaskNumber;
}

interface CloseArgs{
    task: TaskNumber;
    note: string;
}

interface AssignArgs{
    task: TaskNumber;
    to: string;
}

const tasks = new TaskService();
const agents = new AgentService();

export const taskNumberOf = (task: PipelineTaskModel): number => task.position + 1;

export const agentNamed = async (pipelineId: string, name: string): Promise<AgentModel | null> => {
    const fleet = await AgentModel.findBy({ pipelineId });

    return fleet.find((agent) => agent.name.toLowerCase() === name.trim().toLowerCase()) ?? null;
};

const unknownAgent = (name: string): string => `No agent in this pipeline is called ${name}. Use a name from the fleet listed in your instructions.`;

const taskOf = (pipelineId: string, task: number): Promise<PipelineTaskModel | null> => PipelineTaskModel.findOneBy({ pipelineId, position: task - 1 });

const missingTask = (task: number): string => `There is no task ${task}. The open tasks are listed in your instructions.`;

const tellOrchestrator = async ({ pipeline, agent }: ToolContext, text: string) => {
    if(agent.role === 'orchestrator') return;
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' });
    await deliver(orchestrator.id, text);
};

const handOver = async (context: ToolContext, task: PipelineTaskModel, owner: AgentModel) => {
    if(owner.id === context.agent.id) return;
    await deliver(owner.id, `${context.agent.name} gave you task ${taskNumberOf(task)}: ${task.title}`);
};

export const addTask: Tool = toolOf<AddArgs>({
    name: 'add_task',
    description: 'Add a task to the pipeline\'s list, owned by the agent named in owner, or by nobody yet when owner is null. The owner hears about it and starts on it.',
    parameters: typia.llm.parameters<AddArgs>(),
    validate: typia.createValidate<AddArgs>(),
    run: async (context, { title, owner }) => {
        const holder = owner === null ? null : await agentNamed(context.pipeline.id, owner);
        if(owner !== null && holder === null) return unknownAgent(owner);
        const added = await tasks.add(context.pipeline.id, { title, state: 'pending', ownerId: holder?.id ?? null, addedById: context.agent.id, note: '' });
        const task = await PipelineTaskModel.findOneByOrFail({ id: added.id });
        if(holder !== null) await handOver(context, task, holder);

        return `Added task ${taskNumberOf(task)}${holder === null ? '' : ` for ${holder.name}`}.`;
    }
});

export const assignTask: Tool = toolOf<AssignArgs>({
    name: 'assign_task',
    description: 'Give an existing task to the agent named in to, who hears about it and starts on it.',
    parameters: typia.llm.parameters<AssignArgs>(),
    validate: typia.createValidate<AssignArgs>(),
    run: async (context, { task, to }) => {
        const found = await taskOf(context.pipeline.id, task);
        if(found === null) return missingTask(task);
        const owner = await agentNamed(context.pipeline.id, to);
        if(owner === null) return unknownAgent(to);
        await tasks.move(found.id, { state: found.state === 'active' ? 'active' : 'pending', ownerId: owner.id, note: found.note });
        await handOver(context, found, owner);

        return `Task ${task} is now ${owner.name}'s.`;
    }
});

export const takeTask: Tool = toolOf<TaskArgs>({
    name: 'take_task',
    description: 'Take a task and start it. It becomes yours and active, and the researcher sees you working on it.',
    parameters: typia.llm.parameters<TaskArgs>(),
    validate: typia.createValidate<TaskArgs>(),
    run: async ({ pipeline, agent }, { task }) => {
        const found = await taskOf(pipeline.id, task);
        if(found === null) return missingTask(task);
        await tasks.move(found.id, { state: 'active', ownerId: agent.id, note: found.note });
        await agents.setStatus(agent.id, { status: 'working', task: found.title });

        return `You took task ${task}: ${found.title}`;
    }
});

const clearedOf = async ({ pipeline }: ToolContext): Promise<string> => {
    if(await PipelineTaskModel.existsBy({ pipelineId: pipeline.id, state: In(['pending', 'active']) })) return '';
    const { stage } = await pipelineModel(pipeline.id);
    if(stage === 'complete') return '';

    return ` That closes every task on the board, so nothing is left to do in the ${stage} stage. If its work is done, call advance_stage, and if it is not, add the tasks that remain.`;
};

const close = (state: Extract<TaskState, 'done' | 'dropped'>, verb: string) => async (context: ToolContext, { task, note }: CloseArgs): Promise<string> => {
    const found = await taskOf(context.pipeline.id, task);
    if(found === null) return missingTask(task);
    await tasks.move(found.id, { state, ownerId: found.ownerId ?? context.agent.id, note });
    const cleared = await clearedOf(context);
    await tellOrchestrator(context, `${context.agent.name} ${verb} task ${task}, "${found.title}". ${note}${cleared}`);

    return `Task ${task} is ${state}.${context.agent.role === 'orchestrator' ? cleared : ''}`;
};

export const finishTask: Tool = toolOf<CloseArgs>({
    name: 'finish_task',
    description: 'Mark a task done, with a note of one to three sentences on what you found or made and where it is. The orchestrator hears about it.',
    parameters: typia.llm.parameters<CloseArgs>(),
    validate: typia.createValidate<CloseArgs>(),
    run: close('done', 'finished')
});

export const dropTask: Tool = toolOf<CloseArgs>({
    name: 'drop_task',
    description: 'Drop a task that should not be done, with the reason in the note. The orchestrator hears about it.',
    parameters: typia.llm.parameters<CloseArgs>(),
    validate: typia.createValidate<CloseArgs>(),
    run: close('dropped', 'dropped')
});
