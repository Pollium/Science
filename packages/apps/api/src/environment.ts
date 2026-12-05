import { isOmniSignIn } from '@/modules/iam/services/omni';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT_ENV = fileURLToPath(new URL('../../../../.env', import.meta.url));
const DEFAULT_PORT = '4300';
const OMNI_ENV = ['OMNI_API_URL', 'OMNI_SERVICE_KEY', 'JWT_SECRET'];

const assertOmniEnvironment = (): void => {
    const missing = OMNI_ENV.filter((name) => (process.env[name] ?? '') === '');
    if(missing.length > 0) throw new Error(`SIGN_IN=omni needs ${missing.join(', ')}`);
};

export const loadEnvironment = (): void => {
    process.env.TZ = 'UTC';
    if(existsSync(ROOT_ENV)) process.loadEnvFile(ROOT_ENV);
    process.env.PORT ??= process.env.API_PORT ?? DEFAULT_PORT;
    if(isOmniSignIn()) assertOmniEnvironment();
};
