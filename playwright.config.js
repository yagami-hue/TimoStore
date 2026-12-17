import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.js',
  use: {
    baseURL: 'http://127.0.0.1:1420',
    channel: process.platform === 'win32' ? 'msedge' : undefined
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1',
    url: 'http://127.0.0.1:1420',
    reuseExistingServer: false
  }
})
