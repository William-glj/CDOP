import { defineConfig, devices } from '@playwright/test';

// Requisito previo: PostgreSQL levantado (`npm run db:up` en la raíz).
// Playwright arranca el backend y el frontend si no están ya en marcha.
const FRONTEND_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';
const BACKEND_URL = process.env.E2E_API_URL ?? 'http://localhost:4000';

export default defineConfig({
  testDir: './specs',
  globalSetup: './global-setup.ts',
  // Los flujos comparten base de datos: se ejecutan en serie.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-ES',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run migrate && npx tsx src/server.ts',
      cwd: '../backend',
      url: `${BACKEND_URL}/health`,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: '../frontend',
      url: FRONTEND_URL,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { VITE_API_URL: BACKEND_URL },
    },
  ],
});
