import type { Plugin } from 'vite'

/**
 * Writes a Content-Security-Policy into every built page. GitHub Pages cannot send the header,
 * so it goes in a <meta> tag, first in <head>.
 *
 * Only what each kind of page uses is allowed. The sign-in and account pages (src/launch) talk to
 * Google sign-in and Akyu's functions and load no analytics; the web app (src/app) reaches nothing
 * outside the site; every other page has the analytics script and the contact form, and cannot
 * reach sign-in. Add a new outside address here when the
 * site starts using one: the browser console names whatever was blocked.
 */
const SHARED = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
]
const LAUNCH = {
  // The Google profile photo on the settings page.
  img: 'https://lh3.googleusercontent.com',
  script: 'https://www.gstatic.com/firebasejs/ https://apis.google.com',
  connect:
    'https://us-central1-akyuflow-3dc04.cloudfunctions.net https://identitytoolkit.googleapis.com ' +
    'https://securetoken.googleapis.com https://www.googleapis.com https://apis.google.com',
  frame: 'https://akyuflow-3dc04.firebaseapp.com https://accounts.google.com https://apis.google.com',
}
// Akyu on the web keeps everything in the browser: it loads nothing from elsewhere and sends nothing.
const APP = {
  img: '',
  script: '',
  connect: '',
  frame: "'none'",
}
const PUBLIC = {
  // Directory badges in the footer (Twelve Tools, Startup Fame, Fazier).
  img: 'https://twelve.tools https://startupfa.me https://fazier.com',
  script: 'https://cloud.umami.is',
  connect: 'https://cloud.umami.is https://gateway.umami.is https://api.web3forms.com',
  frame: "'none'",
}

/** The page's own inline scripts are allowed by their hash, so no others can run. */
async function inlineHashes(html: string): Promise<string[]> {
  const hashes: string[] = []
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|application\/ld\+json/.test(attributes)) continue
    const bytes = new TextEncoder().encode(code.replace(/\r\n?/g, '\n')) // as the browser reads it
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    hashes.push(`'sha256-${btoa(String.fromCharCode(...digest))}'`)
  }
  return hashes
}

export function contentSecurityPolicy(): Plugin {
  return {
    name: 'akyu-csp',
    apply: 'build', // the dev server needs inline scripts and a socket of its own
    transformIndexHtml: {
      order: 'post',
      async handler(html) {
        const sources = /<div id="root" data-page="app"/.test(html)
          ? APP
          : /<div id="root" data-page="(login|account|settings|pricing|download|return)"/.test(html) ? LAUNCH : PUBLIC
        const scripts = ["'self'", ...(await inlineHashes(html)), sources.script].join(' ').trim()
        const policy = [
          ...SHARED,
          `img-src 'self' data: blob: ${sources.img}`.trim(),
          `script-src ${scripts}`,
          `connect-src 'self' ${sources.connect}`.trim(),
          `frame-src ${sources.frame}`,
        ].join('; ')
        // Straight after the charset, which browsers look for in the first 1024 bytes, and before any script.
        const tags = `<meta http-equiv="Content-Security-Policy" content="${policy}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />`
        const secured = html.replace(/<meta charset="utf-8"\s*\/?>/i, (charset) => `${charset}
    ${tags}`)
        if (secured === html) throw new Error('csp.ts: this page has no <meta charset="utf-8"> to put the policy after')
        return secured
      },
    },
  }
}
