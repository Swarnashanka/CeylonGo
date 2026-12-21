import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API is reached on the same origin in every environment: Vite proxies /api
// in development and server/serve.mjs proxies it in the demo/production server.
// Set VITE_API_BASE_URL only when the API is hosted on a different origin, in
// which case the backend must allow that origin in CORS_ALLOWED_ORIGINS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // Same-origin in development: the browser calls /api on this server and
    // Vite forwards it to Spring Boot, so no CORS is involved and the refresh
    // cookie behaves exactly as it will behind the production server.
    // changeOrigin:false keeps the visitor's Host (localhost:5173) on the
    // upstream request and xfwd adds X-Forwarded-*, so Spring treats the call
    // as same-origin and builds absolute URLs for the origin actually used.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: false,
        xfwd: true,
      },
    },
  },
  preview: {
    port: 4173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
