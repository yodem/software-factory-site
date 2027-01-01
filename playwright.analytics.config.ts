import { defineConfig, devices } from '@playwright/test'
// `pnpm build` and `pnpm build:ga` first: out/ is the site without an id on 4173, out-ga/ the one with a dummy id on 4174.
const serve = (port: number, root: string) => ({ command: `ROOT=${root} PORT=${port} node scripts/serve.mjs`, url: `http://localhost:${port}`, reuseExistingServer: true })
export default defineConfig({
  testDir: 'tests', testMatch: 'analytics.e2e.ts', fullyParallel: true, workers: 4, timeout: 40_000,
  use: { baseURL: 'http://localhost:4174' },
  webServer: [serve(4173, 'out'), serve(4174, 'out-ga')],
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
})
