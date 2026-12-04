import { readableConfig } from '@pollium/readable-react/app/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default readableConfig({
    plugins: [
        react(),
        tailwindcss()
    ],
    server: {
        port: 5181
    }
}, { api: 'http://localhost:4300' });
