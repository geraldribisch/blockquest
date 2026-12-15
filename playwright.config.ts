import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/blockquest/`,
    trace: 'off',
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'pixel7',
      use: {
        ...devices['Pixel 7'],
        geolocation: { latitude: 48.2262, longitude: 16.3755, accuracy: 10 },
        permissions: ['geolocation'],
        locale: 'de-AT',
      },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/blockquest/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
