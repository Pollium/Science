import AgentModel from '@/modules/agents/models/Agent';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { FleetWorkspace } from '@/modules/fleet/services/workspace';
import { Llm, Picture, ToolSpec } from '@/modules/gateways/services/llm';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { IValidation } from 'typia';

export interface ToolContext{
    run: FleetRun;
    pipeline: PipelineModel;
    agent: AgentModel;
    loop: AgentLoop;
    workspace: FleetWorkspace;
    llm: Llm;
}

export type Stop = 'continue' | 'wait' | 'finish';

export interface ToolResult{
    content: string;
    stop: Stop;
    pictures?: Picture[];
}

export interface Tool{
    spec: ToolSpec;
    call: (context: ToolContext, text: string) => Promise<ToolResult>;
}

interface Definition<Args>{
    name: string;
    description: string;
    parameters: object;
    validate: (input: unknown) => IValidation<Args>;
    run: (context: ToolContext, args: Args) => Promise<string | ToolResult>;
}

const parsedOf = (text: string): unknown => {
    try{
        return JSON.parse(text === '' ? '{}' : text);
    }catch(error: unknown){
        if(error instanceof SyntaxError) return error;
        throw error;
    }
};

const mismatchOf = (errors: IValidation.IError[]): string => errors.map((error) => `${error.path} should be ${error.expected}`).join(', ');

export const NO_PARAMETERS = { type: 'object', properties: {}, required: [], additionalProperties: false };

export const said = (content: string): ToolResult => ({ content, stop: 'continue' });

export const toolOf = <Args>({ name, description, parameters, validate, run }: Definition<Args>): Tool => ({
    spec: { type: 'function', function: { name, description, parameters } },
    call: async (context, text) => {
        const parsed = parsedOf(text);
        if(parsed instanceof SyntaxError) return said(`The arguments for ${name} were not valid JSON (${parsed.message}). Call it again with a JSON object.`);
        const checked = validate(parsed);
        if(!checked.success) return said(`The arguments for ${name} did not fit: ${mismatchOf(checked.errors)}. Call it again with arguments that fit.`);
        const outcome = await run(context, checked.data);

        return typeof outcome === 'string' ? said(outcome) : outcome;
    }
});
