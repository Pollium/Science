import { clusterOf, fakeRunner, runnerUrl, signIn } from '@/modules/clusters/tests/support';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { expectError, request } from '@pollium/readable/testing/request';
import { binary } from '@pollium/readable-contracts/gateway';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const CREDENTIAL = 'scr_workspace-runner';
const PIPELINE_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e9f';
const DIRECTORY = '/srv/science/ptm-thermal';
const FILES = [{ path: 'paper/main.tex', size: 772, isText: true }];
const COMPILED = { isOk: false, seconds: 2.4, errors: [{ file: 'paper/sections/results.tex', line: 12, message: 'Undefined control sequence.' }] };
const REWRITE = { model: 'claude-opus-5-5', path: 'paper/sections/results.tex', file: 'One.\nTwo.\n', passage: 'Two.', fromLine: 2, toLine: 2, request: 'Say it plainly.', attached: [] };

const workspaceOf = async (labId: string, clusterId: string): Promise<Workspace> => Workspace.create({ labId, pipelineId: PIPELINE_ID, clusterId, image: 'science-workspace:dev', path: DIRECTORY, editorUrl: 'http://localhost:8443/?folder=/workspace', cpuLimit: 16, memoryGb: 48, tools: [{ name: 'TeX Live', version: '2025', reason: 'Builds the paper' }] }).save();

const streamOf = (pieces: string[]): Response => new Response(pieces.map((piece) => `data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`).join(''));

describe('workspaces', () => {
    const ctx = useApp();
    const runners: GatewayClient[] = [];
    let url = '';

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    afterEach(() => {
        for(const runner of runners.splice(0)) runner.close();
        vi.unstubAllGlobals();
    });

    const setUp = async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const workspace = await workspaceOf(ada.labId, cluster.id);

        return { ada, grace, workspace, params: { id: workspace.id } };
    };

    const connect = async (answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown>) => {
        runners.push(await fakeRunner(url, CREDENTIAL, answers));
    };

    it('reads a workspace of the caller\'s lab', async () => {
        const { ada, grace, workspace, params } = await setUp();
        const read = (await request(ctx.app, workspaceRoutes.read, { headers: ada.headers, params })).data();

        expect(read).toMatchObject({ id: workspace.id, pipelineId: PIPELINE_ID, path: DIRECTORY, cpuLimit: 16, memoryGb: 48 });
        expect(read.tools).toEqual([{ name: 'TeX Live', version: '2025', reason: 'Builds the paper' }]);
        expectError(await request(ctx.app, workspaceRoutes.read, { headers: grace.headers, params }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.read, { params }), 401, 'Auth::Unauthorized');
    });

    it('lists the files the runner finds in the workspace directory', async () => {
        const { ada, grace, params } = await setUp();
        const asked: unknown[] = [];
        await connect({
            'files.list': (data: unknown) => {
                asked.push(data);

                return FILES;
            }
        });

        expect((await request(ctx.app, workspaceRoutes.files, { headers: ada.headers, params })).data()).toEqual(FILES);
        expect(asked).toEqual([{ workspaceId: params.id, directory: DIRECTORY }]);
        expectError(await request(ctx.app, workspaceRoutes.files, { headers: grace.headers, params }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.files, { params }), 401, 'Auth::Unauthorized');
    });

    it('lists one folder of the workspace, asking the runner for that folder alone', async () => {
        const { ada, params } = await setUp();
        const asked: unknown[] = [];
        const paper = [{ path: 'paper/sections', size: 0, isText: false, isFolder: true }, { path: 'paper/main.tex', size: 22, isText: true, isFolder: false }];
        await connect({
            'files.dir': (data: unknown) => {
                asked.push(data);

                return paper;
            }
        });

        expect((await request(ctx.app, workspaceRoutes.entries, { headers: ada.headers, params, query: { folder: 'paper' } })).data()).toEqual(paper);
        expect(asked).toEqual([{ workspaceId: params.id, directory: DIRECTORY, folder: 'paper' }]);
    });

    it('folds the whole listing of an older runner into the folder asked for', async () => {
        const { ada, params } = await setUp();
        await connect({ 'files.list': () => FILES });

        const top = (await request(ctx.app, workspaceRoutes.entries, { headers: ada.headers, params, query: { folder: '' } })).data();
        const paper = (await request(ctx.app, workspaceRoutes.entries, { headers: ada.headers, params, query: { folder: 'paper' } })).data();

        expect(top).toEqual([{ path: 'paper', size: 0, isText: false, isFolder: true }]);
        expect(paper).toEqual([{ path: 'paper/main.tex', size: 772, isText: true, isFolder: false }]);
    });

    it('answers that the workspace is offline when its machine has no runner', async () => {
        const { ada, params } = await setUp();

        expectError(await request(ctx.app, workspaceRoutes.files, { headers: ada.headers, params }), 503, 'Runner::Offline');
    });

    it('serves a file with its media type', async () => {
        const { ada, grace, params } = await setUp();
        await connect({ 'files.read': () => binary({ mediaType: 'image/svg+xml' }, new TextEncoder().encode('<svg/>')) });
        const query = { path: 'figures/fig1.svg' };
        const read = await request(ctx.app, workspaceRoutes.file, { headers: ada.headers, params, query });

        expect(read.status).toBe(200);
        expect(read.body).toBe('<svg/>');
        expectError(await request(ctx.app, workspaceRoutes.file, { headers: grace.headers, params, query }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.file, { params, query }), 401, 'Auth::Unauthorized');
    });

    it('answers the runner\'s refusal of a path outside the workspace', async () => {
        const { ada, params } = await setUp();
        await connect({
            'files.read': () => {
                throw RunnerErrors.OutsideWorkspace();
            }
        });

        expectError(await request(ctx.app, workspaceRoutes.file, { headers: ada.headers, params, query: { path: '../../.env' } }), 403, 'Runner::OutsideWorkspace');
    });

    it('writes a text file through the runner', async () => {
        const { ada, grace, params } = await setUp();
        const written: string[] = [];
        await connect({
            'files.write': (data: unknown, bytes?: Uint8Array) => {
                written.push(`${JSON.stringify(data)} ${new TextDecoder().decode(bytes)}`);

                return { path: 'paper/main.tex', size: bytes?.length ?? 0, isText: true };
            }
        });
        const query = { path: 'paper/main.tex' };
        const saved = await request(ctx.app, workspaceRoutes.writeFile, { headers: ada.headers, params, query, body: { text: '\\section{Results}' } });

        expect(saved.status).toBe(204);
        expect(written).toEqual([`${JSON.stringify({ workspaceId: params.id, directory: DIRECTORY, path: 'paper/main.tex' })} \\section{Results}`]);
        expectError(await request(ctx.app, workspaceRoutes.writeFile, { headers: grace.headers, params, query, body: { text: '' } }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.writeFile, { params, query, body: { text: '' } }), 401, 'Auth::Unauthorized');
    });

    it('compiles in the workspace image and serves the PDF', async () => {
        const { ada, grace, params } = await setUp();
        const jobs: unknown[] = [];
        await connect({
            'compile': (data: unknown) => {
                jobs.push(data);

                return COMPILED;
            },
            'compile.pdf': () => binary({ mediaType: 'application/pdf' }, new TextEncoder().encode('%PDF-1.5'))
        });
        const compiled = await request(ctx.app, workspaceRoutes.compile, { headers: ada.headers, params });
        const pdf = await request(ctx.app, workspaceRoutes.pdf, { headers: ada.headers, params });

        expect(compiled.data()).toEqual(COMPILED);
        expect(jobs).toEqual([{ workspaceId: params.id, directory: DIRECTORY, image: 'science-workspace:dev' }]);
        expect(pdf.body).toBe('%PDF-1.5');
        expectError(await request(ctx.app, workspaceRoutes.compile, { headers: grace.headers, params }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.pdf, { headers: grace.headers, params }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.compile, { params }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, workspaceRoutes.pdf, { params }), 401, 'Auth::Unauthorized');
    });

    it('streams the writer\'s rewrite of a passage from the gateway', async () => {
        const { ada, grace, params } = await setUp();
        const sent: string[] = [];
        vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
            sent.push(String(init.body));

            return streamOf(['Two, ', 'plainly.']);
        });
        const rewritten = await request(ctx.app, workspaceRoutes.rewrite, { headers: ada.headers, params, body: REWRITE });
        const asked = JSON.parse(sent[0]);

        expect(rewritten.status).toBe(200);
        expect(rewritten.body).toBe('Two, plainly.');
        expect(asked.model).toBe('claude-opus-5-5');
        expect(asked.messages[1].content).toContain('The passage to change is line 2.\n\nTwo.');
        expect(asked.messages[1].content).toContain('The researcher asks: Say it plainly.');
        expectError(await request(ctx.app, workspaceRoutes.rewrite, { headers: grace.headers, params, body: REWRITE }), 404, 'Workspace::NotFound');
        expectError(await request(ctx.app, workspaceRoutes.rewrite, { params, body: REWRITE }), 401, 'Auth::Unauthorized');
    });

    it('answers that the writer is unavailable when the gateway refuses', async () => {
        const { ada, params } = await setUp();
        vi.stubGlobal('fetch', async () => new Response('', { status: 401 }));

        expectError(await request(ctx.app, workspaceRoutes.rewrite, { headers: ada.headers, params, body: REWRITE }), 502, 'Workspace::WriterUnavailable');
    });
});
