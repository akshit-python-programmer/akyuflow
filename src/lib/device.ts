/**
 * What the visitor is holding. Akyu installs only on Windows, so a phone or tablet gets the
 * "email me the link" form where a computer gets the Microsoft Store.
 */
const ua = navigator.userAgent

/** A phone or tablet. An iPad calls itself a Mac, but no Mac has a touch screen. */
export const onPhone =
  /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)

/** Inside Instagram, TikTok or Facebook's own browser, where Google refuses to sign people in. */
export const inAppBrowser = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(ua)
