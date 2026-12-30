import { defineConfig, devices } from '@playwright/test'
// Runs against the built site: `pnpm build` first.
export default defineConfig({
  testDir: 'tests', testMatch: '*.e2e.ts', fullyParallel: true, workers: 4, timeout: 40_000,
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }, { name: 'phone', use: { ...devices['Pixel 7'] } }],
})
