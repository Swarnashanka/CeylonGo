import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API is reached cross-origin (see touristpay.cors.allowed-origins on the
// backend). In production the built files can be served by any static host.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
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
