import { defineConfig } from 'vite'

/*
 * The site is the registration bot alone: a static page in `index.html` plus
 * the plain scripts in `public/`. No framework plugin is needed, and `base`
 * is relative so the same build works from a domain root and from a project
 * sub-path such as GitHub Pages.
 */
export default defineConfig({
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
