import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Netlify publishes this directory (see netlify.toml).
    outDir: 'build',
    emptyOutDir: true,
    // The largest chunk is three.js for the walkout intro (about 520 kB, 130 kB gzipped). It is
    // loaded only when the intro plays, so it is allowed above the default 500 kB warning.
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 3000,
    open: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
  },
})
