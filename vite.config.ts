import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // works from any folder, such as GitHub Pages
  plugins: [vue()],
  test: { include: ['test/**/*.test.ts'], environment: 'jsdom' },
})
