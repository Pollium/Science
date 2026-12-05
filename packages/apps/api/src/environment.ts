import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT_ENV = fileURLToPath(new URL('../../../../.env', import.meta.url));
const DEFAULT_PORT = '4300';

export const loadEnvironment = (): void => {
    process.env.TZ = 'UTC';
    if(existsSync(ROOT_ENV)) process.loadEnvFile(ROOT_ENV);
    process.env.PORT ??= process.env.API_PORT ?? DEFAULT_PORT;
};
