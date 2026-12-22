import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/pleat/',
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'], testTimeout: 120_000 },
});
