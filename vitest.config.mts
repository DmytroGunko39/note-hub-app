import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Same alias as in tsconfig.json
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  // tsconfig.json keeps JSX as is for Next.js; tests need it compiled
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'node',
    // Route handlers do not load without it; .test never resolves to a real host
    env: { BACKEND_URL: 'http://backend.test' },
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**'],
  },
});
