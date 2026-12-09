import { defineConfig } from 'vitest/config';

// Unit tests only (no Vite app plugins needed). End-to-end tests live in e2e/ and run with Playwright.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'happy-dom',
    restoreMocks: true,
    unstubGlobals: true,
  },
});
