import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: 'http://127.0.0.1:5263',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    trace: 'retain-on-failure',
  },
  projects: [{name:'chromium',use:{browserName:'chromium'}},{ name: 'webkit', use: { browserName: 'webkit' } }],
  webServer: {
    cwd: '..',
    command: 'npm run dev -- --host 127.0.0.1 --port 5263 --strictPort',
    url: 'http://127.0.0.1:5263',
    reuseExistingServer: false,
  },
})



