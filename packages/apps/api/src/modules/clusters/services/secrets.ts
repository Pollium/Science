import { createHash, randomBytes } from 'node:crypto';

const TOKEN_PREFIX = 'sct_';
const TOKEN_BYTES = 18;
const CREDENTIAL_PREFIX = 'scr_';
const CREDENTIAL_BYTES = 32;

const secretOf = (prefix: string, size: number): string => `${prefix}${randomBytes(size).toString('base64url')}`;

export const newConnectToken = (): string => secretOf(TOKEN_PREFIX, TOKEN_BYTES);

export const newCredential = (): string => secretOf(CREDENTIAL_PREFIX, CREDENTIAL_BYTES);

export const hashOf = (secret: string): string => createHash('sha256').update(secret).digest('hex');
