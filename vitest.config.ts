import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname),
    },
  },
  test: {
    include: ['lib/__tests__/**/*.test.ts', 'app/__tests__/**/*.test.ts'],
    exclude: ['**/._*', '**/node_modules/**'],
    globals: true,
  },
});
