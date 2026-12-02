import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5174';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  webServer: [
    {
      command: 'npm run dev -w @second-life/server',
      url: 'http://127.0.0.1:4100/api/health',
      reuseExistingServer: true,
      timeout: 120_000
    },
    {
      command: 'npm run dev -w @second-life/web -- --host 127.0.0.1 --port 5174',
      url: baseURL,
      reuseExistingServer: true,
      timeout: 120_000
    }
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ]
});
