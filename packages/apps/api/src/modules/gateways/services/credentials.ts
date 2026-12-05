import Gateway from '@/modules/gateways/models/Gateway';
import { SecretCipher } from '@pollium/readable/auth/secrets';

export interface ServerAccess{
    baseUrl: string;
    key: string;
}

const DEFAULT_URL = 'https://gateway.pollium.io';
const HINT_HEAD = 8;
const HINT_TAIL = 4;
const HINTED_LENGTH = 24;

export const serverAccess = (): ServerAccess => ({ baseUrl: process.env.GATEWAY_URL ?? DEFAULT_URL, key: process.env.GATEWAY_KEY ?? '' });

export const cipher = (): SecretCipher => new SecretCipher(process.env.ENCRYPTION_KEY ?? '');

export const hintOf = (key: string): string => key.length < HINTED_LENGTH ? `…${key.slice(-HINT_TAIL)}` : `${key.slice(0, HINT_HEAD)}…${key.slice(-HINT_TAIL)}`;

export const keyOf = (gateway: Gateway): string => gateway.encryptedKey === null ? serverAccess().key : cipher().decrypt(gateway.encryptedKey);

export const keyHintOf = (gateway: Gateway): string => gateway.encryptedKey === null ? hintOf(serverAccess().key) : gateway.keyHint;
