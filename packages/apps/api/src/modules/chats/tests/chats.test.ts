import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import ChatTurn from '@/modules/chats/models/ChatTurn';
import { useApp } from '@tests/app';
import BaseQueue from '@pollium/readable/queues/BaseQueue';
import { expectError, request } from '@pollium/readable/testing/request';
import { StartChatInput } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';
import { labRoutes } from '@science/contracts/labs/routes';
import { describe, expect, it, vi } from 'vitest';

const MODEL = 'claude-opus-5-5';
const FIRST: StartChatInput = { model: MODEL, text: 'Phonon transport in twisted bilayers', files: [], intent: 'frontier' };
const REPLY = { text: 'Only the cross-plane part', files: [], intent: null };

describe('chats', () => {
    const ctx = useApp();

    const researcher = async (email: string): Promise<string> => {
        const { token } = (await request(ctx.app, labRoutes.signIn, { body: { email, name: 'Ada' } })).data();

        return (await request(ctx.app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } })).data().researcher.id;
    };

    const colleagueOf = async (researcherId: string): Promise<string> => {
        const lab = await Member.findOneByOrFail({ researcherId });
        const colleague = await Researcher.create({ email: 'grace@lab.test', name: 'Grace' }).save();
        await Member.create({ labId: lab.labId, researcherId: colleague.id, role: 'researcher' }).save();

        return colleague.id;
    };

    const started = async (as: string, input: StartChatInput = FIRST) => (await request(ctx.app, chatRoutes.start, { as, body: input })).data();

    const settle = async (chatId: string) => {
        await ChatTurn.update({ chatId, state: 'working' }, { state: 'done', text: 'Which interface?' });
    };

    it('starts a chat with the researcher turn and a lead turn at work on it', async () => {
        const ada = await researcher('ada@lab.test');
        const res = await request(ctx.app, chatRoutes.start, { as: ada, body: FIRST });

        expect(res.status).toBe(201);
        const chat = res.data();
        expect(chat.title).toBe('Phonon transport in twisted bilayers');
        expect(chat.model).toBe(MODEL);
        expect(chat.turns.map((turn) => [turn.role, turn.state, turn.intent])).toEqual([['researcher', 'done', 'frontier'], ['lead', 'working', null]]);
        expect((await request(ctx.app, chatRoutes.read, { as: ada, params: { id: chat.id } })).data()).toEqual(chat);
        expect(BaseQueue.prototype.add).toHaveBeenCalledWith({ chatId: chat.id, turnId: chat.turns[1]?.id });
    });

    it('fails the lead turn when its job cannot be queued', async () => {
        const ada = await researcher('ada@lab.test');
        vi.mocked(BaseQueue.prototype.add).mockRejectedValueOnce(new Error('Redis is down'));

        expectError(await request(ctx.app, chatRoutes.start, { as: ada, body: FIRST }), 500, 'Server::Internal');
        expect((await ChatTurn.findOneByOrFail({ role: 'lead' })).state).toBe('failed');
    });

    it('names a chat after its first line, or after the first file when there is no text', async () => {
        const ada = await researcher('ada@lab.test');
        const long = await started(ada, { ...FIRST, text: 'How does interfacial thermal conductance change when the twist angle between graphene layers grows past one degree\nand more' });
        const file = await started(ada, { ...FIRST, text: '', files: [{ name: 'draft.tex', size: 4, text: 'body' }] });

        expect(long.title).toBe('How does interfacial thermal conductance change when the twist…');
        expect(file.title).toBe('draft.tex');
    });

    it('lists the researcher chats, newest first, and nobody else sees them', async () => {
        const ada = await researcher('ada@lab.test');
        const first = await started(ada);
        const second = await started(ada, { ...FIRST, text: 'Second idea' });
        const grace = await colleagueOf(ada);
        const list = await request(ctx.app, chatRoutes.list, { as: ada });

        expect(list.data().map((chat) => chat.id)).toEqual([second.id, first.id]);
        expect((await request(ctx.app, chatRoutes.list, { as: grace })).data()).toEqual([]);
        expectError(await request(ctx.app, chatRoutes.read, { as: grace, params: { id: first.id } }), 404, 'Chat::NotFound');
    });

    it('keeps a chat from another lab', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const alan = await researcher('alan@other.test');
        const params = { id: chat.id };

        expectError(await request(ctx.app, chatRoutes.read, { as: alan, params }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, chatRoutes.send, { as: alan, params, body: REPLY }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, chatRoutes.retry, { as: alan, params }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, chatRoutes.rename, { as: alan, params, body: { title: 'Mine' } }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, chatRoutes.chooseModel, { as: alan, params, body: { model: MODEL } }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, chatRoutes.remove, { as: alan, params }), 404, 'Chat::NotFound');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, chatRoutes.list), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, chatRoutes.start, { body: FIRST }), 401, 'Auth::Unauthorized');
    });

    it('takes the next turn once the lead has answered, and not before', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const params = { id: chat.id };

        expectError(await request(ctx.app, chatRoutes.send, { as: ada, params, body: REPLY }), 409, 'Chat::Busy');
        await settle(chat.id);
        const sent = await request(ctx.app, chatRoutes.send, { as: ada, params, body: REPLY });

        expect(sent.status).toBe(200);
        expect(sent.data().turns.map((turn) => [turn.role, turn.state, turn.text])).toEqual([
            ['researcher', 'done', FIRST.text],
            ['lead', 'done', 'Which interface?'],
            ['researcher', 'done', REPLY.text],
            ['lead', 'working', '']
        ]);
    });

    it('drops the failed turns when the researcher tries again', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const params = { id: chat.id };
        await ChatTurn.update({ chatId: chat.id, state: 'working' }, { state: 'failed' });
        const retried = await request(ctx.app, chatRoutes.retry, { as: ada, params });

        expect(retried.data().turns.map((turn) => [turn.role, turn.state])).toEqual([['researcher', 'done'], ['lead', 'working']]);
        expect(retried.data().turns[1]?.id).not.toBe(chat.turns[1]?.id);
        expectError(await request(ctx.app, chatRoutes.retry, { as: ada, params }), 409, 'Chat::Busy');
    });

    it('refuses an empty turn and attachments past the cap', async () => {
        const ada = await researcher('ada@lab.test');
        const huge = { name: 'notes.txt', size: 200_000, text: 'x'.repeat(200_000) };

        expectError(await request(ctx.app, chatRoutes.start, { as: ada, body: { ...FIRST, text: '  ' } }), 400, 'Chat::EmptyTurn');
        expectError(await request(ctx.app, chatRoutes.start, { as: ada, body: { ...FIRST, files: [huge, huge] } }), 413, 'Chat::FilesTooLarge');
        expect((await request(ctx.app, chatRoutes.start, { as: ada, body: { ...FIRST, files: [huge] } })).status).toBe(201);
    });

    it('renames a chat, and refuses a blank name', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const params = { id: chat.id };
        const renamed = await request(ctx.app, chatRoutes.rename, { as: ada, params, body: { title: '  Twisted bilayers  ' } });

        expect(renamed.data()).toEqual({ id: chat.id, title: 'Twisted bilayers', createdAt: chat.createdAt });
        expectError(await request(ctx.app, chatRoutes.rename, { as: ada, params, body: { title: ' ' } }), 400, 'Chat::InvalidTitle');
        expect((await request(ctx.app, chatRoutes.list, { as: ada })).data()[0]?.title).toBe('Twisted bilayers');
    });

    it('sets the model the lead answers with', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const chosen = await request(ctx.app, chatRoutes.chooseModel, { as: ada, params: { id: chat.id }, body: { model: 'claude-sonnet-5-5' } });

        expect(chosen.data().model).toBe('claude-sonnet-5-5');
        expect((await request(ctx.app, chatRoutes.read, { as: ada, params: { id: chat.id } })).data().model).toBe('claude-sonnet-5-5');
    });

    it('deletes a chat with its turns', async () => {
        const ada = await researcher('ada@lab.test');
        const chat = await started(ada);
        const removed = await request(ctx.app, chatRoutes.remove, { as: ada, params: { id: chat.id } });

        expect(removed.status).toBe(204);
        expectError(await request(ctx.app, chatRoutes.read, { as: ada, params: { id: chat.id } }), 404, 'Chat::NotFound');
        expect(await ChatTurn.countBy({ chatId: chat.id })).toBe(0);
    });
});
