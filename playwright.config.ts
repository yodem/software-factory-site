import { defineConfig, devices } from '@playwright/test'
// Runs against the built site: `pnpm build` first. With BASE_URL it runs against a live address instead.
const live = process.env.BASE_URL
export default defineConfig({
  testDir: 'tests', testMatch: '*.e2e.ts', testIgnore: 'analytics.e2e.ts', // needs its own build: playwright.analytics.config.ts
  fullyParallel: true, workers: 4, timeout: 40_000,
  use: { baseURL: live || 'http://localhost:4173' },
  webServer: live ? undefined : { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }, { name: 'phone', use: { ...devices['Pixel 7'] } }],
})
