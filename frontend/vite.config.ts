import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API is reached cross-origin (see ceylongo.cors.allowed-origins on the
// backend). In production the built files can be served by any static host.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // Same-origin in development: the browser calls /api on this server and
    // Vite forwards it to Spring Boot, so no CORS is involved and the refresh
    // cookie behaves exactly as it will behind the production server.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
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
