import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', viewport: { width: 1280, height: 900 } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173' },
})
