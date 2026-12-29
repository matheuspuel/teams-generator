import { defineConfig, devices } from '@playwright/test'

const isCI = !!process.env.CI
const port = 4173

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: `http://localhost:${port}`,
    locale: 'en-US',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'bun run build:web && bun e2e/server.ts',
    env: { PORT: String(port) },
    port,
    reuseExistingServer: !isCI,
    timeout: 180_000,
  },
})
