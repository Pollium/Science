import { lastLineOf, ran } from '@/process';
import { ContainerRuntime } from '@/runtime';
import { CompileJob } from '@science/contracts/runner/domain';
import { CompileError, CompileResult } from '@science/contracts/workspaces/domain';
import { randomBytes } from 'node:crypto';

const PAPER = 'paper';
const BUILD = 'build';
const ERROR_LINE = /^(?:\.\/)?([^:\n]+\.(?:tex|sty|cls)):(\d+): (.+)$/gm;
const NO_DOCKER = 'Docker could not start the workspace image. Run pnpm infra once to build it.';
const FAILED = 'latexmk failed.';
const DEFAULT_ID = 1000;
const TENTHS = 10;
const MS_PER_TENTH = 100;
const SUFFIX_BYTES = 3;

export const errorsOf = (log: string): CompileError[] => {
    const seen = new Set<string>();

    return [...log.matchAll(ERROR_LINE)].flatMap(([, file, line, message]) => {
        const key = `${file}:${line}:${message}`;
        if(seen.has(key)) return [];
        seen.add(key);

        return [{ file: `${PAPER}/${file}`, line: Number(line), message: message.trim() }];
    });
};

const failureOf = (message: string, seconds: number): CompileResult => ({ isOk: false, seconds, errors: [{ file: '', line: 0, message }] });

export class Compiler{
    #runtime: ContainerRuntime | null;
    #prefix: string;
    #running = new Map<string, Promise<CompileResult>>();

    constructor(runtime: ContainerRuntime | null, prefix: string){
        this.#runtime = runtime;
        this.#prefix = prefix;
    }

    compile(job: CompileJob, directory: string): Promise<CompileResult>{
        const current = this.#running.get(directory);
        if(current !== undefined) return current;
        const next = this.#latexmk(job, directory).finally(() => this.#running.delete(directory));
        this.#running.set(directory, next);

        return next;
    }

    async #latexmk(job: CompileJob, directory: string): Promise<CompileResult>{
        if(this.#runtime === null) return failureOf(NO_DOCKER, 0);
        const started = performance.now();
        const user = `${process.getuid?.() ?? DEFAULT_ID}:${process.getgid?.() ?? DEFAULT_ID}`;
        const name = `${this.#prefix}${job.workspaceId}-latexmk-${randomBytes(SUFFIX_BYTES).toString('hex')}`;
        const outcome = await ran(this.#runtime.command, ['run', '--rm', '--name', name, '--network', 'none', '--user', user, '-e', 'HOME=/tmp', '-v', `${directory}:/workspace`, '-w', `/workspace/${PAPER}`, '--entrypoint', 'latexmk', job.image, '-interaction=nonstopmode', '-file-line-error', `-outdir=${BUILD}`, 'main.tex']);
        const seconds = Math.round((performance.now() - started) / MS_PER_TENTH) / TENTHS;
        const errors = errorsOf(outcome.stdout);
        if(outcome.isOk || errors.length > 0) return { isOk: outcome.isOk && errors.length === 0, seconds, errors };
        const isRuntime = outcome.isMissing || outcome.stderr.includes(this.#runtime.command) || outcome.stderr.includes('Unable to find image');

        return failureOf(isRuntime ? NO_DOCKER : lastLineOf(outcome.stderr, FAILED), seconds);
    }
}
