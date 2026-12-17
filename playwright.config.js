import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 180000,
  expect: { timeout: 12000 },
  use: {
    baseURL: 'http://127.0.0.1:5199',
    channel: process.env.PW_CHANNEL || 'chrome',
    viewport: { width: 1366, height: 768 },
    actionTimeout: 15000,
    screenshot: 'only-on-failure',
  },
  reporter: 'list',
})
