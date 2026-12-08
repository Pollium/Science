import Cluster from '@/modules/clusters/models/Cluster';
import { clusterOf, fakeRunner } from '@/modules/clusters/tests/support';
import Gateway from '@/modules/gateways/models/Gateway';
import { CHAT_ENDPOINT, SEARCH_ENDPOINT } from '@/modules/gateways/services/gateways';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { NEW_PIPELINE, memberOf } from '@/modules/pipelines/tests/fixtures';
import { eventBus } from '@pollium/readable/events/EventBus';
import { GatewayClient } from '@pollium/readable/gateway/client';
import BaseQueue from '@pollium/readable/queues/BaseQueue';
import { binary } from '@pollium/readable-contracts/gateway';
import { CreatePipelineInput, Pipeline } from '@science/contracts/pipelines/domain';
import { WorkspaceRemoval } from '@science/contracts/runner/domain';
import typia from 'typia';
import { vi } from 'vitest';

export interface Call{
    name: string;
    args: object;
}

export interface Turn{
    text?: string;
    calls?: Call[];
    tokens?: number;
}

export type Script = Record<string, Turn[]>;

interface Named{
    function: { name: string };
}

export interface AskedMessage{
    role: string;
    content: string;
    tool_calls?: Named[];
    pictures?: string[];
}

interface WirePart{
    type: string;
    text?: string;
    image_url?: { url: string };
}

interface WireMessage{
    role: string;
    content: string | WirePart[];
    tool_calls?: Named[];
}

export interface Asked{
    agent: string | null;
    model: string;
    messages: AskedMessage[];
    tools: string[];
}

interface ChatBody{
    model: string;
    messages: WireMessage[];
    tools?: Named[];
}

export interface Machine{
    cluster: Cluster;
    gateway: Gateway;
}

interface Targeted{
    path: string;
}

export const CREDENTIAL = 'scr_fleet-runner';
export const DEFAULT_TOKENS = 100;
const IDLE_TEXT = 'Nothing more to do for now.';
const SUMMARY_TEXT = 'I created the surveyor and wrote the first tasks.';
const MAX_JOBS = 200;
const AGENT = /^## You\nYou are (.+)\.$/m;
const PDF = '%PDF-1.5\n1 0 obj << /Type /Page >> endobj\n2 0 obj << /Type /Page >> endobj\n';

const parseChat = typia.json.createAssertParse<ChatBody>();

const askedOf = ({ content, ...rest }: WireMessage): AskedMessage => typeof content === 'string'
    ? { ...rest, content }
    : { ...rest, content: content.map((part) => part.text ?? '').join(''), pictures: content.flatMap((part) => part.image_url === undefined ? [] : [part.image_url.url]) };
const assertTargeted = typia.createAssert<Targeted>();
const assertRemoval = typia.createAssert<WorkspaceRemoval>();

const sse = (chunks: object[]): Response => new Response([...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`), 'data: [DONE]\n\n'].join(''), { headers: { 'content-type': 'text/event-stream' } });

const chunksOf = ({ text = '', calls = [], tokens = DEFAULT_TOKENS }: Turn, step: number): object[] => [
    ...(text === '' ? [] : [{ choices: [{ delta: { content: text } }] }]),
    ...calls.map((call, index) => ({ choices: [{ delta: { tool_calls: [{ index, id: `call-${step}-${index}`, function: { name: call.name, arguments: JSON.stringify(call.args) } }] } }] })),
    { choices: [], usage: { prompt_tokens: tokens - 1, completion_tokens: 1, cost: tokens / 1_000_000 } }
];

export const RESOLVED_DOI = '10.1103/PhysRevB.73.054104';
const OPENALEX_HOST = 'api.openalex.org';
const NOT_FOUND = 404;
const WORK = { doi: 'https://doi.org/10.1103/physrevb.73.054104', title: 'Structure identification at high temperature', publication_year: 2006, cited_by_count: 412, authorships: [{ author: { display_name: 'Ada Lovelace' } }, { author: { display_name: 'Emmy Noether' } }], primary_location: { source: { display_name: 'Physical Review B' } }, open_access: { oa_url: 'https://arxiv.org/abs/cond-mat/0601001' }, abstract_inverted_index: { Classifiers: [0], tested: [1], near: [2], melting: [3] } };

const openAlex = (url: URL): Response => url.pathname.toLowerCase().endsWith(RESOLVED_DOI.toLowerCase()) ? new Response(JSON.stringify(WORK), { headers: { 'content-type': 'application/json' } }) : new Response('', { status: NOT_FOUND });

const SEARCHED = { grounding: { generic: [{ url: 'https://doi.org/10.1103/PhysRevB.73.054104', title: 'Structure identification at high temperature', snippets: ['Classifiers tested on bulk crystals near melting.'] }] } };

export const scriptedGateway = (script: Script) => {
    const asked: Asked[] = [];
    const left = new Map(Object.entries(script).map(([name, turns]) => [name, [...turns]]));
    const fetcher = vi.fn(async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
        const url = new URL(input instanceof Request ? input.url : input);
        if(url.hostname === OPENALEX_HOST) return openAlex(url);
        if(url.pathname === '/res/v1/llm/context') return new Response(JSON.stringify(SEARCHED), { headers: { 'content-type': 'application/json' } });
        const body = parseChat(String(init?.body));
        const messages = body.messages.map(askedOf);
        const agent = AGENT.exec(messages[0]?.content ?? '')?.[1] ?? null;
        asked.push({ agent, model: body.model, messages, tools: (body.tools ?? []).map((tool) => tool.function.name) });
        if(agent === null) return sse(chunksOf({ text: SUMMARY_TEXT }, asked.length));

        return sse(chunksOf(left.get(agent)?.shift() ?? { text: IDLE_TEXT }, asked.length));
    });
    vi.stubGlobal('fetch', fetcher);

    return asked;
};

export const workspaceFiles = () => {
    const files = new Map<string, string>();
    const written = new Map<string, Uint8Array>();
    const removed: WorkspaceRemoval[] = [];
    const answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown> = {
        'workspace.start': () => ({ name: 'science-fleet-test', state: 'running' }),
        'workspace.remove': (data) => {
            const removal = assertRemoval(data);
            removed.push(removal);

            return { name: 'science-fleet-test', directory: `/srv/science/${removal.directory}` };
        },
        'files.list': () => [...files].map(([path, text]) => ({ path, size: text.length, isText: true })),
        'files.read': (data) => binary({ mediaType: 'text/plain; charset=utf-8' }, new TextEncoder().encode(files.get(assertTargeted(data).path) ?? '')),
        'files.write': (data, bytes) => {
            const { path } = assertTargeted(data);
            files.set(path, new TextDecoder().decode(bytes));
            written.set(path, bytes ?? new Uint8Array());

            return { path, size: bytes?.length ?? 0, isText: true };
        },
        'compile': () => ({ isOk: true, seconds: 1.5, errors: [] }),
        'compile.pdf': () => binary({ mediaType: 'application/pdf' }, new TextEncoder().encode(PDF))
    };

    return { files, written, removed, answers };
};

export const connectRunner = (url: string, answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown>): Promise<GatewayClient> => fakeRunner(url, CREDENTIAL, answers);

export const machineOf = async (labId: string): Promise<Machine> => {
    const cluster = await clusterOf(labId, CREDENTIAL);
    const gateway = await Gateway.create({ labId, name: 'Sentinel', baseUrl: 'https://gateway.test', encryptedKey: null, keyHint: '', isDefault: true, endpoints: [CHAT_ENDPOINT, SEARCH_ENDPOINT], models: ['claude-opus-5-5', 'claude-sonnet-5-5'] }).save();

    return { cluster, gateway };
};

export const startPipeline = async (labId: string, { cluster, gateway }: Machine, change: Partial<CreatePipelineInput>): Promise<Pipeline> => {
    const pipeline = await new PipelineService().create(labId, await memberOf(labId), { ...NEW_PIPELINE, kind: 'frontier', clusterId: cluster.id, gatewayId: gateway.id, ...change });
    await eventBus.settled();

    return pipeline;
};

export const queued = () => vi.mocked(BaseQueue.prototype.add);

export const jobsRunner = () => {
    let cursor = queued().mock.calls.length;

    return async (): Promise<unknown[]> => {
        const failures: unknown[] = [];
        let ran = 0;
        await eventBus.settled();
        while(cursor < queued().mock.calls.length){
            const queue = queued().mock.contexts[cursor];
            const [data] = queued().mock.calls[cursor];
            cursor += 1;
            ran += 1;
            if(ran > MAX_JOBS) throw new Error(`More than ${MAX_JOBS} jobs ran, so the loops never settle`);
            if(!(queue instanceof BaseQueue)) throw new Error('A job was queued outside a queue');
            await queue.process(data).catch((failure: unknown) => failures.push(failure));
            await eventBus.settled();
        }

        return failures;
    };
};
