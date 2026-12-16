import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { contentSecurityPolicy } from './csp.ts'

// Canonical links, og:url and structured data read %VITE_SITE_URL%. A build without
// it (by hand, or a CI run that forgets it) would point them all at "/", which
// search engines treat as broken, so fall back to the live address.
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env
if (!env.VITE_SITE_URL?.trim()) env.VITE_SITE_URL = 'https://akyu.life'

// base: './' keeps every asset URL relative, so the built site works unchanged at
// https://<user>.github.io/<repo>/, at a user/org root site, or on a custom domain.
export default defineConfig({
  base: './',
  plugins: [react(), contentSecurityPolicy()],
  build: {
    // The one big chunk is three.js for the 3D ghost. It is loaded on demand,
    // after the page is already usable, so its size is expected.
    chunkSizeWarningLimit: 1000,
    // Each page is its own HTML file, so GitHub Pages serves /privacy/, /terms/,
    // /about/ and /contact/ directly, with no server-side routing.
    rollupOptions: {
      input: {
        // The home page is the marketing page; landing/ only redirects old links to it.
        main: 'index.html',
        landing: 'landing/index.html',
        login: 'login/index.html',
        pricing: 'pricing/index.html',
        account: 'account/index.html',
        settings: 'account/settings/index.html',
        return: 'checkout/return/index.html',
        download: 'download/index.html',
        privacy: 'privacy/index.html',
        terms: 'terms/index.html',
        about: 'about/index.html',
        contact: 'contact/index.html',
        future: 'future/index.html',
        // Akyu itself, in the browser: the planner, the ghost and the timer, saved in localStorage.
        app: 'app/index.html',
      },
    },
  },
})
