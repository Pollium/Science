import { readableConfig } from '@pollium/readable-react/app/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { CompileError, CompileResult, WorkspaceFile } from '@science/contracts/workspaces/domain';
import { execFile } from 'node:child_process';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Connect, Plugin, loadEnv } from 'vite';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const env = loadEnv('development', ROOT, 'GATEWAY_');
const gatewayKey = env.GATEWAY_KEY ?? '';

const PROJECTS: Record<string, string> = {
    'ptm-thermal': 'deploy/workspace/demo',
    'wre-revision': 'deploy/workspace/revision'
};
const PAPER = 'paper';
const IMAGE = 'science-workspace:dev';
const TEXT = new Set(['.tex', '.bib', '.cls', '.sty', '.bst', '.py', '.md', '.csv', '.json', '.txt', '']);
const SKIPPED = new Set(['build', 'node_modules', '__pycache__']);
const MEDIA: Record<string, string> = { '.pdf': 'application/pdf', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const MAX_BYTES = 2_000_000;
const ERROR_LINE = /^(?:\.\/)?([^:\n]+\.(?:tex|sty|cls)):(\d+): (.+)$/gm;
const NO_DOCKER = 'Docker could not start the workspace image. Run pnpm infra once to build it.';

const running = new Map<string, Promise<CompileResult>>();

const send = (response: ServerResponse, status: number, body: string | Buffer, type = 'application/json'): void => {
    response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    response.end(body);
};

const inside = (base: string, path: string): string | null => {
    const target = resolve(base, path);

    return target.startsWith(base + sep) ? target : null;
};

const walk = async (base: string, folder: string): Promise<WorkspaceFile[]> => {
    const entries = await readdir(join(base, folder), { withFileTypes: true });
    const files = await Promise.all(entries.filter((entry) => !entry.name.startsWith('.') && !SKIPPED.has(entry.name)).map(async (entry) => {
        const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
        if(entry.isDirectory()) return walk(base, path);
        const { size } = await stat(join(base, path));

        return [{ path, size, isText: TEXT.has(extname(entry.name)) }];
    }));

    return files.flat().sort((left, right) => left.path.localeCompare(right.path));
};

const bodyOf = (request: IncomingMessage): Promise<string> => new Promise((done, fail) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if(size > MAX_BYTES) request.destroy(new Error('too large'));
        else chunks.push(chunk);
    });
    request.on('end', () => done(Buffer.concat(chunks).toString('utf8')));
    request.on('error', fail);
});

const errorsOf = (log: string): CompileError[] => {
    const seen = new Set<string>();

    return [...log.matchAll(ERROR_LINE)].flatMap(([, file, line, message]) => {
        const key = `${file}:${line}:${message}`;
        if(seen.has(key)) return [];
        seen.add(key);

        return [{ file: `${PAPER}/${file}`, line: Number(line), message: message.trim() }];
    });
};

const latexmk = (base: string): Promise<CompileResult> => new Promise((done) => {
    const started = performance.now();
    const user = `${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}`;
    const args = ['run', '--rm', '--network', 'none', '--user', user, '-e', 'HOME=/tmp', '-v', `${base}:/workspace`, '-w', `/workspace/${PAPER}`, '--entrypoint', 'latexmk', IMAGE, '-interaction=nonstopmode', '-file-line-error', 'main.tex'];
    execFile('docker', args, { maxBuffer: 8_000_000 }, (failure, stdout, stderr) => {
        const seconds = Math.round((performance.now() - started) / 100) / 10;
        const errors = errorsOf(stdout);
        if(failure !== null && errors.length === 0){
            const isDocker = stderr.includes('docker') || stderr.includes('Unable to find image') || 'code' in failure && failure.code === 'ENOENT';
            done({ isOk: false, seconds, errors: [{ file: '', line: 0, message: isDocker ? NO_DOCKER : stderr.trim().split('\n').at(-1) ?? 'latexmk failed.' }] });
            return;
        }
        done({ isOk: errors.length === 0, seconds, errors });
    });
});

const compile = (project: string, base: string): Promise<CompileResult> => {
    const current = running.get(project);
    if(current !== undefined) return current;
    const next = latexmk(base).finally(() => running.delete(project));
    running.set(project, next);

    return next;
};

const serve = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const [project = '', action = ''] = url.pathname.split('/').filter(Boolean);
    const folder = PROJECTS[project];
    if(folder === undefined){
        send(response, 404, JSON.stringify({ message: 'No workspace for this pipeline.' }));
        return;
    }
    const base = resolve(ROOT, folder);
    const path = url.searchParams.get('path') ?? '';
    const target = inside(base, path);

    if(request.method === 'GET' && action === 'files'){
        send(response, 200, JSON.stringify(await walk(base, '')));
        return;
    }
    if(request.method === 'POST' && action === 'compile'){
        send(response, 200, JSON.stringify(await compile(project, base)));
        return;
    }
    if(request.method === 'GET' && action === 'pdf'){
        send(response, 200, await readFile(join(base, PAPER, 'build', 'main.pdf')), 'application/pdf');
        return;
    }
    if(target === null || relative(base, target).split(sep).some((part) => part.startsWith('.') || SKIPPED.has(part))){
        send(response, 403, JSON.stringify({ message: 'Outside the workspace.' }));
        return;
    }
    if(request.method === 'GET' && action === 'file'){
        send(response, 200, await readFile(target), MEDIA[extname(target)] ?? 'text/plain; charset=utf-8');
        return;
    }
    if(request.method === 'PUT' && action === 'file' && TEXT.has(extname(target))){
        await stat(target);
        await writeFile(target, await bodyOf(request));
        send(response, 204, '');
        return;
    }
    send(response, 405, JSON.stringify({ message: 'Not allowed.' }));
};

const workspaceApi = (): Plugin => ({
    name: 'science-workspace-api',
    apply: 'serve',
    configureServer(server){
        const handle: Connect.NextHandleFunction = (request, response) => {
            serve(request, response).catch(() => send(response, 404, JSON.stringify({ message: 'Not found.' })));
        };
        server.middlewares.use('/workspace-api', handle);
    }
});

export default readableConfig({
    plugins: [
        react(),
        tailwindcss(),
        workspaceApi()
    ],
    server: {
        port: Number(process.env.WEB_PORT ?? 5181),
        proxy: {
            '^/gateway/': {
                target: env.GATEWAY_URL ?? 'https://gateway.pollium.io',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/gateway/, ''),
                headers: { 'Authorization': `Bearer ${gatewayKey}`, 'X-Subscription-Token': gatewayKey }
            }
        }
    }
}, { api: process.env.API_URL ?? 'http://localhost:4300' });
