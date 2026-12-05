import ChatTurn from '@/modules/chats/models/ChatTurn';
import LeadService from '@/modules/chats/services/lead';
import { Answer, ConverseInput, GatewayError, Llm, ToolCall } from '@/modules/gateways/services/llm';
import { useApp } from '@tests/app';
import { eventBus } from '@pollium/readable/events/EventBus';
import { request } from '@pollium/readable/testing/request';
import { Chat, ChatTurn as TurnView, StartChatInput } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';
import { labRoutes } from '@science/contracts/labs/routes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Round = (input: ConverseInput) => Answer;

const NO_USAGE = { tokens: 0, costUsd: 0 };

const FIRST: StartChatInput = { model: 'claude-opus-5-5', text: 'Phonon transport in twisted bilayers', files: [], intent: 'frontier' };
const DRAFT = { kind: 'frontier', title: 'Thermal conductance across twisted bilayer interfaces', area: 'Phonon transport in 2D materials.', question: 'How does the twist angle set the conductance?', seeds: ['10.1103/PhysRevB.1'] };
const FINAL = `The question looks open. Start the pipeline whenever you are ready.\n\n\`\`\`pipeline\n${JSON.stringify(DRAFT)}\n\`\`\``;
const SOURCES = [{ url: 'https://arxiv.org/abs/2401.00001', title: 'Phonons in twisted graphene', snippets: ['Twist angle and heat.'] }];

const call = (id: string, name: string, args: object): ToolCall => ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } });

describe('the lead', () => {
    const ctx = useApp();
    let converse = vi.spyOn(Llm.prototype, 'converse');
    let emit = vi.spyOn(eventBus, 'emit');

    beforeEach(() => {
        converse = vi.spyOn(Llm.prototype, 'converse');
        emit = vi.spyOn(eventBus, 'emit');
        vi.spyOn(Llm.prototype, 'search').mockResolvedValue(SOURCES);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    const script = (...rounds: Round[]) => {
        for(const round of rounds) converse.mockImplementationOnce(async (input) => round(input));
    };

    const started = async (): Promise<{ chat: Chat; as: string }> => {
        const { token } = (await request(ctx.app, labRoutes.signIn, { body: { email: 'ada@lab.test', name: 'Ada' } })).data();
        const as = (await request(ctx.app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } })).data().researcher.id;

        return { chat: (await request(ctx.app, chatRoutes.start, { as, body: FIRST })).data(), as };
    };

    const replied = async (): Promise<Chat> => {
        const { chat, as } = await started();
        await new LeadService().reply(chat.id, chat.turns[1]?.id ?? '');

        return (await request(ctx.app, chatRoutes.read, { as, params: { id: chat.id } })).data();
    };

    const sentTurns = (): TurnView[] => emit.mock.calls.flatMap(([event, payload]) => event === 'chat.turn' && 'turn' in payload ? [payload.turn] : []);

    it('works through its tools, then answers with a draft that names the chat', async () => {
        script(
            () => ({ text: 'Let me check the literature first.', calls: [call('a', 'literature_search', { query: 'twisted bilayer phonon conductance' })], usage: NO_USAGE }),
            () => ({ text: '', calls: [call('b', 'templates_list', {})], usage: NO_USAGE }),
            ({ onText }) => {
                onText?.('The question');
                return { text: FINAL, calls: [], usage: NO_USAGE };
            }
        );
        const chat = await replied();
        const lead = chat.turns[1];

        expect(lead?.state).toBe('done');
        expect(lead?.text).toBe(FINAL);
        expect(lead?.work).toEqual([
            { kind: 'note', text: 'Let me check the literature first.' },
            { kind: 'tools', activities: [
                { id: 'a', tool: 'literature_search', subject: 'twisted bilayer phonon conductance', state: 'done', sources: [{ url: SOURCES[0]?.url, title: SOURCES[0]?.title }] },
                { id: 'b', tool: 'templates_list', subject: '', state: 'done', sources: [] }
            ] }
        ]);
        expect(chat.title).toBe(DRAFT.title);
        expect(chat.draft).toEqual(DRAFT);
    });

    it('asks the gateway with the prompt for the intent, the history and every tool result', async () => {
        script(
            () => ({ text: '', calls: [call('a', 'literature_search', { query: 'twist angle heat' })], usage: NO_USAGE }),
            () => ({ text: 'Open.', calls: [], usage: NO_USAGE })
        );
        await replied();
        const [first, second] = converse.mock.calls.map(([input]) => input);

        expect(first?.model).toBe(FIRST.model);
        expect(first?.messages[0]?.content).toContain('The researcher chose a frontier pipeline.');
        expect(first?.messages[1]).toEqual({ role: 'user', content: FIRST.text });
        expect(first?.tools?.map((tool) => tool.function.name)).toEqual(['literature_search', 'pipelines_list', 'pipeline_read', 'clusters_list', 'templates_list']);
        expect(second?.messages.at(-1)).toEqual({ role: 'tool', tool_call_id: 'a', content: expect.stringContaining(`[1] ${SOURCES[0]?.title}`) });
    });

    it('gives up after six rounds, the last one without tools', async () => {
        converse.mockImplementation(async () => ({ text: '', calls: [call(crypto.randomUUID(), 'templates_list', {})], usage: NO_USAGE }));
        const chat = await replied();

        expect(chat.turns[1]?.state).toBe('failed');
        expect(converse).toHaveBeenCalledTimes(6);
        expect(converse.mock.calls.at(-1)?.[0].tools).toEqual([]);
    });

    it('fails the turn when the gateway does not answer', async () => {
        converse.mockRejectedValue(new GatewayError('The gateway answered 502'));
        const chat = await replied();

        expect(chat.turns[1]?.state).toBe('failed');
        expect(sentTurns().at(-1)?.state).toBe('failed');
    });

    it('sends the text it writes about ten times a second', async () => {
        converse.mockImplementationOnce(async ({ onText }) => {
            for(let piece = 1; piece <= 30; piece++){
                onText?.('word '.repeat(piece));
                await new Promise((done) => setTimeout(done, 10));
            }
            return { text: 'word '.repeat(30), calls: [], usage: NO_USAGE };
        });
        await replied();
        const writing = sentTurns().filter((turn) => turn.state === 'writing');

        expect(writing.length).toBeGreaterThanOrEqual(2);
        expect(writing.length).toBeLessThanOrEqual(4);
        expect(sentTurns().at(-1)).toMatchObject({ state: 'done', text: 'word '.repeat(30) });
        expect(emit).toHaveBeenCalledWith('chat.saved', expect.objectContaining({ title: FIRST.text }));
    });

    it('leaves a turn alone once it is no longer answering', async () => {
        const { chat } = await started();
        const turnId = chat.turns[1]?.id ?? '';
        await ChatTurn.update({ id: turnId }, { state: 'done', text: 'Answered.' });
        await new LeadService().reply(chat.id, turnId);

        expect(converse).not.toHaveBeenCalled();
        expect((await ChatTurn.findOneByOrFail({ id: turnId })).text).toBe('Answered.');
    });
});
