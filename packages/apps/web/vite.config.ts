import { readableConfig } from '@pollium/readable-react/app/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default readableConfig({
    plugins: [
        react(),
        tailwindcss()
    ],
    test: {
        environment: 'node'
    },
    server: {
        port: Number(process.env.WEB_PORT ?? 5181),
        proxy: {
            '^/api/': { changeOrigin: false }
        }
    }
}, { api: process.env.API_URL ?? 'http://localhost:4300' });
