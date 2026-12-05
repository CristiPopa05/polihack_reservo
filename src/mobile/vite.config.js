import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { qrcode } from 'vite-plugin-qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:8787',
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (proxyRequest, request) => {
        // Only same-origin requests from this dev page use the trusted local
        // proxy. Preserve other Origins so the API can reject them normally.
        if (request.headers.origin === `http://${request.headers.host}`) {
          proxyRequest.removeHeader('origin');
        }
      });
    },
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), qrcode()],
  server: { host: '0.0.0.0', port: 5173, strictPort: true, proxy: apiProxy },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true, proxy: apiProxy },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
