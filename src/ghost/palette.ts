/**
 * The ghost's colours. All of them are the site's own (see the CSS variables
 * in src/styles): ink, the three tones, blush and the "empty" whites the body
 * shows above the timer's fill line.
 */

export type ToneName = 'mint' | 'peach' | 'lilac'

export const INK = '#1e1b4b'
/** The site's --ink-soft: the hem's torn edge, thinking dots and z's. */
export const INK_SOFT = '#57547f'
export const EMPTY = '#ffffff'
export const EMPTY_SHADE = '#e7e5f4'
export const BLUSH = '#ff8fa8'

export const TONES: Record<ToneName, { base: string; shade: string; light: string }> = {
  mint: { base: '#5fe3c0', shade: '#35c3a0', light: '#a9f2dd' },
  peach: { base: '#ffb58c', shade: '#f5935f', light: '#ffd9c2' },
  lilac: { base: '#b9b0ff', shade: '#988cf0', light: '#dad5ff' },
}
