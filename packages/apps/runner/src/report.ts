import { GatewayClient } from '@pollium/readable/gateway/client';

const STATUS: Record<GatewayClient['status'], string> = {
    connecting: 'calling the api',
    open: 'connected, waiting for work',
    reconnecting: 'the api is out of reach, calling again',
    closed: 'stopped'
};

export const say = (line: string) => {
    process.stdout.write(`science-runner: ${line}\n`);
};

export const report = (client: GatewayClient, onRefused: (code: string) => void) => {
    client.onStatus((status) => say(STATUS[status]));
    client.onError((code) => {
        say(`the api refused this machine (${code})`);
        onRefused(code);
    });
};
