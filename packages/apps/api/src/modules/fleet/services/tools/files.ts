import { CommandResult, commandRunner, endingOf } from '@/modules/fleet/services/commands';
import { refreshDraft } from '@/modules/fleet/services/paper';
import { NO_PARAMETERS, Tool, ToolContext, toolOf } from '@/modules/fleet/services/tools/tool';
import PipelineService from '@/modules/pipelines/services/pipelines';
import typia, { tags } from 'typia';

interface PathArgs{
    path: string;
}

interface WriteArgs{
    path: string;
    text: string;
}

interface FolderArgs{
    folder: string;
}

interface CommandArgs{
    title: string;
    command: string;
    cwd: string;
    timeoutMinutes: number & tags.Minimum<1> & tags.Maximum<1440>;
}

const READ_CHARS = 40_000;
const LISTED = 300;
const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;

const pipelines = new PipelineService();

export const readFile: Tool = toolOf<PathArgs>({
    name: 'read_file',
    description: 'Read a text file in the workspace, by its path from the workspace root, such as paper/sections/introduction.tex.',
    parameters: typia.llm.parameters<PathArgs>(),
    validate: typia.createValidate<PathArgs>(),
    run: async ({ workspace }, { path }) => {
        const text = await workspace.readText(path);
        if(text === null) return `${path} is not a text file.`;
        if(text.length <= READ_CHARS) return text === '' ? `${path} is empty.` : text;

        return `${text.slice(0, READ_CHARS)}\n\n[${path} goes on for ${text.length - READ_CHARS} more characters that were cut here.]`;
    }
});

export const writeFile: Tool = toolOf<WriteArgs>({
    name: 'write_file',
    description: 'Write a whole text file in the workspace, creating it and its folders when they do not exist and replacing it when it does. Only text files (.tex, .bib, .py, .md, .csv, .json, .txt and the like) can be written, never inside paper/build or a hidden folder.',
    parameters: typia.llm.parameters<WriteArgs>(),
    validate: typia.createValidate<WriteArgs>(),
    run: async ({ workspace }, { path, text }) => {
        await workspace.write(path, text);

        return `Wrote ${path}, ${text.length} characters.`;
    }
});

export const listFiles: Tool = toolOf<FolderArgs>({
    name: 'list_files',
    description: 'List the files in a folder of the workspace and everything under it, with their sizes. An empty folder lists the whole workspace.',
    parameters: typia.llm.parameters<FolderArgs>(),
    validate: typia.createValidate<FolderArgs>(),
    run: async ({ workspace }, { folder }) => {
        const prefix = folder.replace(/^\.?\/+|\/+$/g, '');
        const files = (await workspace.list()).filter((file) => prefix === '' || file.path.startsWith(`${prefix}/`));
        if(files.length === 0) return `Nothing is in ${prefix === '' ? 'the workspace' : prefix} yet.`;
        const shown = files.slice(0, LISTED).map((file) => `${file.path} (${file.size} bytes)`).join('\n');

        return files.length > LISTED ? `${shown}\n[and ${files.length - LISTED} more files]` : shown;
    }
});

export const compilePaper: Tool = toolOf<object>({
    name: 'compile',
    description: 'Build the paper with latexmk in the workspace image, from paper/main.tex into paper/build/main.pdf, and report every error with its file and line.',
    parameters: NO_PARAMETERS,
    validate: typia.createValidate<object>(),
    run: async ({ pipeline, workspace }) => {
        const result = await workspace.compile();
        if(!result.isOk) return [`The paper did not build (${result.seconds} s).`, ...result.errors.map((error) => `${error.file}:${error.line}: ${error.message}`)].join('\n');
        const draft = await refreshDraft(pipeline.id, workspace, await workspace.pdf());

        return `The paper built in ${result.seconds} s: ${draft.pages} pages and ${draft.words} words of prose.`;
    }
});

const ran = async ({ run, pipeline, agent, workspace }: ToolContext, { title, command, cwd, timeoutMinutes }: CommandArgs): Promise<CommandResult> => {
    const started = performance.now();
    const result = await commandRunner.runCommand(run.labId, { workspaceId: workspace.id, pipelineId: pipeline.id, agentId: agent.id, title, command, cwd, timeoutMs: timeoutMinutes * MINUTE_MS });
    await pipelines.addSpend(pipeline.id, { agentId: null, tokens: 0, costUsd: 0, computeHours: (performance.now() - started) / HOUR_MS });

    return result;
};

export const runCommand: Tool = toolOf<CommandArgs>({
    name: 'run_command',
    description: 'Run a shell command in the workspace container, where you have root through sudo, and wait for it to end. The title names the run for the researcher, who watches it in the Terminals tab. The cwd is a folder from the workspace root, and the run stops after timeoutMinutes. Returns the exit code and the last lines of output.',
    parameters: typia.llm.parameters<CommandArgs>(),
    validate: typia.createValidate<CommandArgs>(),
    run: async (context, args) => {
        const result = await ran(context, args);

        return `${args.command} ${endingOf(result)}.\n${result.tail}`;
    }
});
