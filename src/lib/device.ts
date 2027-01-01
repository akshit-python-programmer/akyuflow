/**
 * What the visitor is holding. Akyu installs on Windows and on a Mac, so a phone or tablet gets
 * the "email me the link" form where a computer gets its own download.
 */
const ua = navigator.userAgent

/** A phone or tablet. An iPad calls itself a Mac, but no Mac has a touch screen. */
export const onPhone =
  /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)

/** A Mac (never an iPad: see above). A browser does not say whether it has an Apple chip. */
export const onMac = /Macintosh/.test(ua) && !onPhone

/** Akyu's shortcuts for text you select, as the visitor's own system has them. Keep in step with
 * akyu/platform/system.py in the app repository. */
export const FIX_KEYS = [onMac ? 'Control' : 'Ctrl', 'Shift', ';'] as const
export const ASK_KEYS = onMac ? (['Control', 'Shift', 'E'] as const) : (['Ctrl', 'Shift', 'F10'] as const)

/** Inside Instagram, TikTok or Facebook's own browser, where Google refuses to sign people in. */
export const inAppBrowser = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(ua)
