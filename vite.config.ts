import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Use repo base on GitHub Pages; plain / for local dev so Auth popups work cleanly.
  base: command === 'serve' ? '/' : '/Activities/',
  test: {
    environment: 'jsdom',
    globals: true,
    passWithNoTests: true,
  },
}))
