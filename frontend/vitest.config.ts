import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Vitest reuses the React plugin from vite.config.ts but runs in jsdom so
// components can be rendered with @testing-library/react.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    clearMocks: true,
  },
});
