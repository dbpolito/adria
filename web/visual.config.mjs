import {defineConfig} from '@playwright/test'
import {fileURLToPath} from 'node:url'

export default defineConfig({
  testDir: './visual',
  outputDir: '../test-results',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:8812',
    reducedMotion: 'reduce',
    launchOptions: {
      env: process.platform === 'linux' ? {
        ...process.env,
        FONTCONFIG_FILE: fileURLToPath(new URL('./visual/fonts.conf', import.meta.url))
      } : undefined,
      executablePath: process.env.ADRIA_CHROMIUM,
      args: ['--disable-gpu']
    }
  },
  webServer: {
    command: 'python3 -m http.server 8812 --bind 127.0.0.1 --directory ../docs',
    url: 'http://127.0.0.1:8812/assets/live/preview.html'
  }
})
