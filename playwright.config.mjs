import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    // Turns off smooth scrolling and transitions so clicks land where Playwright measured.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'static', testMatch: /static\.spec\.mjs/ },
    {
      name: 'desktop',
      testMatch: /(site|a11y)\.spec\.mjs/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      testMatch: /(site|a11y)\.spec\.mjs/,
      // Pixel 7 is Chromium-based, so only the Chromium browser is needed.
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: 'node tests/support/server.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
