import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    geolocation: { latitude: 51.5, longitude: -0.12 },
    permissions: ['geolocation'],
  },
  projects: [
    {
      // full Chromium build in new headless mode
      name: 'channel-chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      // default: chromium-headless-shell
      name: 'headless-shell',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
