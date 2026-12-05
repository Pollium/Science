import { readableConfig } from '@pollium/readable-react/app/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const env = loadEnv('development', ROOT, 'GATEWAY_');
const gatewayKey = env.GATEWAY_KEY ?? '';

export default readableConfig({
    plugins: [
        react(),
        tailwindcss()
    ],
    server: {
        port: Number(process.env.WEB_PORT ?? 5181),
        proxy: {
            '^/gateway/': {
                target: env.GATEWAY_URL ?? 'https://gateway.pollium.io',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/gateway/, ''),
                headers: { 'Authorization': `Bearer ${gatewayKey}`, 'X-Subscription-Token': gatewayKey }
            }
        }
    }
}, { api: process.env.API_URL ?? 'http://localhost:4300' });
