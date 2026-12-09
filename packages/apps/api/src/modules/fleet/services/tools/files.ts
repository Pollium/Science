import { CommandResult, commandRunner, endingOf } from '@/modules/fleet/services/commands';
import { refreshDraft } from '@/modules/fleet/services/paper';
import { NO_PARAMETERS, Tool, ToolContext, ToolResult, toolOf } from '@/modules/fleet/services/tools/tool';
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
const WAITING = /\bsleep\s+(?:[3-9]\d|\d{3,})|\bwatch\s|\btail\s+(?:-\w+\s+)*-[fF]\b/;
const NO_WAITING = 'Do not wait inside a command with sleep, watch or tail -f, because the fleet pays for every step you spend waiting. Start the run with run_command and end your step, and the exit code and last lines of every run you started reach you as a message when it ends.';
const DETACHING = /\b(?:nohup|setsid|disown)\b/;
const BACKGROUND = /(?<![&>|<])&\s*(?:$|[;)]|done\b)/m;
const WAITS = /\bwait\b/;
const HEREDOC = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?:\n|$)/g;
const isDetaching = (command: string): boolean => {
    const shell = command.replace(HEREDOC, '\n');

    return DETACHING.test(shell) || (BACKGROUND.test(shell) && !WAITS.test(shell));
};
const NO_DETACHING = 'Do not start a run in the background with nohup, setsid, disown or &, because then the command returns at once and nobody can tell you when the run ends, so the fleet waits on it forever. Start each long run as its own run_command, and every independent run in one answer, and its exit code and last lines reach you as a message when it ends.';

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

export const commandWait = { inlineMs: 180_000 };

const settledWithin = <T>(promise: Promise<T>, ms: number): Promise<T | null> => Promise.race([
    promise,
    new Promise<null>((done) => setTimeout(() => done(null), ms).unref())
]);

const minutesSince = (from: Date): number => Math.max(1, Math.round((Date.now() - from.getTime()) / MINUTE_MS));

const saidOf = (command: string, result: CommandResult): string => `${command} ${endingOf(result)}.\n${result.tail}`;

const resting = (content: string): ToolResult => ({ content, stop: 'wait' });

const runOrFollow = async ({ run, pipeline, agent, workspace }: ToolContext, { title, command, cwd, timeoutMinutes }: CommandArgs): Promise<string | ToolResult> => {
    if(WAITING.test(command)) return NO_WAITING;
    if(isDetaching(command)) return NO_DETACHING;
    const request = { workspaceId: workspace.id, pipelineId: pipeline.id, agentId: agent.id, title, command, cwd, timeoutMs: timeoutMinutes * MINUTE_MS };
    const running = await commandRunner.runningOf(request);
    if(running !== null){
        await commandRunner.detach(running.terminalId);

        return resting(`${command} is already running in this workspace, started ${minutesSince(running.startedAt)} minutes ago, so it was not started again. You rest until it ends or someone writes to you, and its exit code and last lines reach you as a message then.`);
    }
    const started = await commandRunner.startCommand(run.labId, request);
    const inline = await settledWithin(started.ending, commandWait.inlineMs);
    if(inline !== null) return saidOf(command, inline);
    started.ending.catch(() => undefined);
    await commandRunner.detach(started.terminalId);
    const finished = await settledWithin(started.ending, 0);
    if(finished !== null) return saidOf(command, finished);

    return resting(`${command} is still running after ${Math.round(commandWait.inlineMs / MINUTE_MS)} minutes and carries on on the machine. You rest until it ends or someone writes to you, and its exit code and last lines reach you as a message then. Start every other run you need in the same answer as this one, since they all go on while you rest.`);
};

export const runCommand: Tool = toolOf<CommandArgs>({
    name: 'run_command',
    description: 'Run a shell command in the workspace container, where you have root through sudo. The title names the run for the researcher, who watches it in the Terminals tab. The cwd is a folder from the workspace root, and the run stops after timeoutMinutes. A command that ends within three minutes returns its exit code and the last lines of output. A longer one keeps running on the machine, you rest until it ends or someone writes to you, and the same report reaches you as a message then, so start every independent run in one answer and never poll a run or wait with sleep.',
    parameters: typia.llm.parameters<CommandArgs>(),
    validate: typia.createValidate<CommandArgs>(),
    run: runOrFollow
});
