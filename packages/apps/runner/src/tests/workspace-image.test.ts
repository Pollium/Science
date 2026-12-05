import { Compiler, errorsOf } from '@/compile';
import { Containers } from '@/containers';
import { ran } from '@/process';
import { detectRuntime } from '@/runtime';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const IMAGE = 'science-workspace:dev';
const PREFIX = 'science-machines-';
const LATEXMKRC = "$pdf_mode = 1;\n$out_dir = 'build';\n";
const OWN_LATEXMKRC = '$pdf_mode = 1;\n';
const PAPER = '\\documentclass{article}\n\\begin{document}\nA paper.\n\\end{document}\n';
const BROKEN = '\\documentclass{article}\n\\begin{document}\nA \\nocommand paper.\n\\end{document}\n';

const runtime = await detectRuntime();
const hasImage = runtime !== null && (await ran(runtime.command, ['image', 'inspect', IMAGE])).isOk;

describe('compile errors', () => {
    it('reads each error once, with its file under paper/', () => {
        const log = './sections/results.tex:12: Undefined control sequence.\n./sections/results.tex:12: Undefined control sequence.\nmain.tex:40: Missing $ inserted.\n';

        expect(errorsOf(log)).toEqual([
            { file: 'paper/sections/results.tex', line: 12, message: 'Undefined control sequence.' },
            { file: 'paper/main.tex', line: 40, message: 'Missing $ inserted.' }
        ]);
    });

    it('says how to get the image when there is no container runtime', async () => {
        const result = await new Compiler(null, PREFIX).compile({ workspaceId: 'machines-none', directory: tmpdir(), image: IMAGE }, tmpdir());

        expect(result).toEqual({ isOk: false, seconds: 0, errors: [{ file: '', line: 0, message: 'Docker could not start the workspace image. Run pnpm infra once to build it.' }] });
    });
});

describe.runIf(hasImage)('in the workspace image', () => {
    let directory = '';
    const workspaceId = `compile-${process.pid}`;

    beforeAll(async () => {
        directory = await mkdtemp(join(tmpdir(), PREFIX));
        await mkdir(join(directory, 'paper'));
        await writeFile(join(directory, 'paper/latexmkrc'), LATEXMKRC);
    });

    afterAll(async () => {
        if(runtime !== null) await ran(runtime.command, ['rm', '-f', `${PREFIX}${workspaceId}`]);
        await rm(directory, { recursive: true, force: true });
    });

    it('builds the paper with latexmk and no network', async () => {
        await writeFile(join(directory, 'paper/main.tex'), PAPER);
        const result = await new Compiler(runtime, PREFIX).compile({ workspaceId, directory, image: IMAGE }, directory);
        const pdf = await readFile(join(directory, 'paper/build/main.pdf'));

        expect(result.isOk).toBe(true);
        expect(result.errors).toEqual([]);
        expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
    });

    it('links each LaTeX error to its line', async () => {
        await writeFile(join(directory, 'paper/main.tex'), BROKEN);
        const result = await new Compiler(runtime, PREFIX).compile({ workspaceId, directory, image: IMAGE }, directory);

        expect(result.isOk).toBe(false);
        expect(result.errors).toEqual([{ file: 'paper/main.tex', line: 3, message: 'Undefined control sequence.' }]);
    });

    it('builds into paper/build when the project\'s own settings name no output folder', async () => {
        await rm(join(directory, 'paper/build'), { recursive: true, force: true });
        await writeFile(join(directory, 'paper/latexmkrc'), OWN_LATEXMKRC);
        await writeFile(join(directory, 'paper/main.tex'), PAPER);
        const result = await new Compiler(runtime, PREFIX).compile({ workspaceId, directory, image: IMAGE }, directory);
        const pdf = await readFile(join(directory, 'paper/build/main.pdf'));

        expect(result.isOk).toBe(true);
        expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
    });

    it('starts the workspace container with its limits and stops it', async () => {
        const containers = new Containers(runtime, PREFIX);
        const started = await containers.start({ workspaceId, directory, image: IMAGE, cpuLimit: 1, memoryGb: 1 }, directory);
        const inspected = runtime === null ? '' : (await ran(runtime.command, ['inspect', '--format', '{{.HostConfig.NanoCpus}} {{.HostConfig.Memory}} {{range .Mounts}}{{.Destination}}{{end}}', started.name])).stdout.trim();
        const stopped = await containers.stop({ workspaceId, directory });

        expect(started).toEqual({ name: `${PREFIX}${workspaceId}`, state: 'running' });
        expect(inspected).toBe(`1000000000 ${1024 ** 3} /workspace`);
        expect(stopped.state).toBe('stopped');
        expect(await containers.start({ workspaceId, directory, image: IMAGE, cpuLimit: 1, memoryGb: 1 }, directory)).toEqual(started);
        await containers.stop({ workspaceId, directory });
    });
});
