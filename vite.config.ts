import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/pleat/',
  // own fixed ports so Pleat never collides with other Vite projects on 5173/4173
  server: { port: 5190, strictPort: true },
  preview: { port: 4190, strictPort: true },
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'], testTimeout: 120_000 },
});
