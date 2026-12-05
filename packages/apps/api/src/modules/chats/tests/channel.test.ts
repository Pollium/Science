import { useApp } from '@tests/app';
import { eventBus } from '@pollium/readable/events/EventBus';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { request } from '@pollium/readable/testing/request';
import { Chat, StartChatInput } from '@science/contracts/chats/domain';
import { chatGateway, chatRoutes } from '@science/contracts/chats/routes';
import { labRoutes } from '@science/contracts/labs/routes';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const FIRST: StartChatInput = { model: 'claude-opus-5-5', text: 'Phonon transport in twisted bilayers', files: [], intent: null };

describe('the chat channel', () => {
    const ctx = useApp();
    const clients: GatewayClient[] = [];
    let url = '';

    beforeAll(async () => {
        url = `${(await ctx.app.listen({ port: 0, host: '127.0.0.1' })).replace('http', 'ws')}${chatGateway.channel}`;
    });

    afterAll(() => {
        for(const client of clients) client.close();
    });

    const signedIn = async (email: string) => {
        const { token } = (await request(ctx.app, labRoutes.signIn, { body: { email, name: 'Ada' } })).data();
        const id = (await request(ctx.app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } })).data().researcher.id;
        const client = new GatewayClient(url, { token });
        clients.push(client);

        return { id, client };
    };

    const next = (client: GatewayClient, type: string): Promise<unknown> => new Promise((done) => {
        const stop = client.on(type, (data) => {
            stop();
            done(data);
        });
    });

    const failure = (client: GatewayClient): Promise<string> => new Promise((done) => {
        client.onError((error) => done(error));
    });

    it('sends the chat on watch, then each turn as it changes', async () => {
        const ada = await signedIn('ada@lab.test');
        const chat: Chat = (await request(ctx.app, chatRoutes.start, { as: ada.id, body: FIRST })).data();
        const saved = next(ada.client, 'chat.saved');
        ada.client.join('chat.watch', { chatId: chat.id }, 'chat.leave');

        expect(await saved).toEqual(chat);
        const lead = chat.turns[1];
        const turn = next(ada.client, 'chat.turn');
        if(lead !== undefined) eventBus.emit('chat.turn', { chatId: chat.id, turn: { ...lead, text: 'The question', state: 'writing' } });

        expect(await turn).toEqual({ chatId: chat.id, turn: expect.objectContaining({ text: 'The question', state: 'writing' }) });
    });

    it('refuses to watch a chat of another lab', async () => {
        const ada = await signedIn('ada@lab.test');
        const chat: Chat = (await request(ctx.app, chatRoutes.start, { as: ada.id, body: FIRST })).data();
        const alan = await signedIn('alan@other.test');
        const refused = failure(alan.client);
        alan.client.send('chat.watch', { chatId: chat.id });

        expect(await refused).toBe('Chat::NotFound');
    });
});
