import typia from '@typia/unplugin/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    plugins: [typia({ tsconfig: root('tsconfig.json'), cache: false })],
    resolve: { alias: { '@': root('src') } },
    build: {
        ssr: root('src/cli.ts'),
        outDir: root('dist'),
        target: 'node22',
        rollupOptions: { output: { banner: '#!/usr/bin/env node' } }
    },
    ssr: { noExternal: ['@pollium/readable', '@science/contracts'] },
    test: { include: ['src/**/*.test.ts'], hookTimeout: 60_000, testTimeout: 60_000 }
});
