import { craftFiles } from '@/modules/fleet/services/bundle';
import { commandRunner } from '@/modules/fleet/services/commands';
import { reasonOf } from '@/modules/fleet/services/failures';
import { ToolContext } from '@/modules/fleet/services/tools/tool';
import { gatesOf } from '@/modules/labs/services/settings';
import { RuntimeError } from '@pollium/readable-contracts/errors';

interface Gate{
    name: string;
    title: string;
    command: string;
}

const PROSE: Gate = { name: 'prose_lint', title: 'prose_lint on the paper', command: 'python3 craft/prose_lint.py paper' };
const READY: Gate = { name: 'ready_check', title: 'ready_check on the paper', command: 'python3 craft/ready_check.py paper' };
const FIGURES: Gate = { name: 'figkit', title: 'figkit check on every figure', command: 'for script in figures/*.py; do [ -e "$script" ] || continue; python3 "$script" || exit 1; done' };
const WORKSPACE_ROOT = '.';
const CRAFT = 'craft';
const GATE_TIMEOUT_MS = 600_000;

const failureOf = async ({ run, pipeline, agent, workspace }: ToolContext, gate: Gate): Promise<string | null> => {
    try{
        const { exitCode, tail } = await commandRunner.runCommand(run.labId, { workspaceId: workspace.id, pipelineId: pipeline.id, agentId: agent.id, title: gate.title, command: gate.command, cwd: WORKSPACE_ROOT, timeoutMs: GATE_TIMEOUT_MS });

        return exitCode === 0 ? null : `${gate.name} failed, so the paper goes back to the fleet before it reaches the researcher.\n${tail}`;
    }catch(error: unknown){
        if(!(error instanceof RuntimeError)) throw error;

        return `The paper cannot reach the researcher yet, because ${gate.name} has to pass first and it could not run: ${reasonOf(error)}.`;
    }
};

const refreshCraft = async ({ workspace }: ToolContext) => {
    for(const file of craftFiles()) await workspace.write(`${CRAFT}/${file.path}`, file.text);
};

export const gateOf = async (context: ToolContext): Promise<string | null> => {
    const { blocksProse, blocksFigures } = await gatesOf(context.run.labId);
    const gates = [READY, ...(blocksProse ? [PROSE] : []), ...(blocksFigures ? [FIGURES] : [])];
    await refreshCraft(context);
    await context.workspace.compile();
    const failures: string[] = [];
    for(const gate of gates){
        const failure = await failureOf(context, gate);
        if(failure !== null) failures.push(failure);
    }

    return failures.length === 0 ? null : failures.join('\n\n');
};
