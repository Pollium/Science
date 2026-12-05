import { readableConfig } from '@pollium/readable/app/vite';

const HOOK_TIMEOUT_MS = 180_000;

export default readableConfig({ test: { hookTimeout: HOOK_TIMEOUT_MS } });
