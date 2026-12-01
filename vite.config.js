import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    // never silently slide to 5174 — the preview proxies 5173 specifically
    strictPort: true,
    allowedHosts: true,
    /*
     * The preview panel can hold a stale document when the dev server is
     * restarted underneath it. `no-store` removes the browser cache from the
     * equation entirely — every load is a fresh fetch.
     */
    headers: {
      'Cache-Control': 'no-store',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
})
