'use strict'

const { defineConfig, devices } = require('@playwright/test')

module.exports = defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.js',
  timeout: 15000,
  retries: 0,
  workers: 1,

  use: {
    baseURL: 'http://localhost:9999',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'off',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'node mock-server.js',
    url: 'http://localhost:9999',
    reuseExistingServer: false,
    timeout: 5000,
  },
})
