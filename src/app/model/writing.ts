/**
 * Fix my message, on this device: Polish, Fix grammar, Shorter, More formal,
 * Friendlier, or your own words for the style.
 *
 * It is a careful set of rewrites, not a language model: it expands chat
 * shorthand, fixes capitals, spacing and punctuation, and changes tone with
 * word lists. It never invents facts, and if nothing needs changing it says so.
 * src/app/model/brain.ts is where a cloud writer would plug in.
 */

export type WriteStyle = 'polish' | 'grammar' | 'shorter' | 'formal' | 'friendlier' | 'own'

export const STYLES: ReadonlyArray<{ id: WriteStyle; label: string }> = [
  { id: 'polish', label: 'Polish' },
  { id: 'grammar', label: 'Fix grammar' },
  { id: 'shorter', label: 'Shorter' },
  { id: 'formal', label: 'More formal' },
  { id: 'friendlier', label: 'Friendlier' },
  { id: 'own', label: 'Your own…' },
]

/** Chat shorthand and common misspellings, whole words only, any case. */
const SHORTHAND: Record<string, string> = {
  sry: 'sorry',
  srry: 'sorry',
  soz: 'sorry',
  cant: 'can’t',
  dont: 'don’t',
  wont: 'won’t',
  didnt: 'didn’t',
  doesnt: 'doesn’t',
  isnt: 'isn’t',
  wasnt: 'wasn’t',
  havent: 'haven’t',
  hasnt: 'hasn’t',
  couldnt: 'couldn’t',
  wouldnt: 'wouldn’t',
  shouldnt: 'shouldn’t',
  im: 'I’m',
  ive: 'I’ve',
  ill: 'I’ll',
  youre: 'you’re',
  theyre: 'they’re',
  thats: 'that’s',
  whats: 'what’s',
  lets: 'let’s',
  u: 'you',
  ur: 'your',
  r: 'are',
  y: 'why',
  pls: 'please',
  plz: 'please',
  thx: 'thanks',
  thnx: 'thanks',
  tnx: 'thanks',
  ty: 'thank you',
  tmrw: 'tomorrow',
  tmr: 'tomorrow',
  tmw: 'tomorrow',
  tmrow: 'tomorrow',
  tomoz: 'tomorrow',
  '2moro': 'tomorrow',
  '2day': 'today',
  tdy: 'today',
  tonite: 'tonight',
  wknd: 'weekend',
  msg: 'message',
  b4: 'before',
  bc: 'because',
  bcs: 'because',
  cuz: 'because',
  coz: 'because',
  abt: 'about',
  ppl: 'people',
  prob: 'probably',
  probs: 'probably',
  idk: 'I don’t know',
  imo: 'in my opinion',
  btw: 'by the way',
  asap: 'as soon as possible',
  gonna: 'going to',
  wanna: 'want to',
  gotta: 'have to',
  kinda: 'kind of',
  sorta: 'sort of',
  ya: 'you',
  ok: 'okay',
  k: 'okay',
  kk: 'okay',
  thurs: 'Thursday',
  thur: 'Thursday',
  tues: 'Tuesday',
  weds: 'Wednesday',
  mon: 'Monday',
  fri: 'Friday',
  hv: 'have',
  gr8: 'great',
  l8r: 'later',
  np: 'no problem',
  w: 'with',
  wat: 'what',
  wht: 'what',
  becuase: 'because',
  definately: 'definitely',
  recieve: 'receive',
  seperate: 'separate',
  untill: 'until',
  tommorow: 'tomorrow',
  tomorow: 'tomorrow',
  alot: 'a lot',
  occured: 'occurred',
  wierd: 'weird',
  teh: 'the',
  i: 'I',
}

const FILLERS = /\b(just|really|actually|basically|literally|totally|honestly|very|quite|kind of|sort of|I think|I guess|I mean|you know|like,)\s+/gi

const LAUGHS = /\s*\b(lol|lmao|haha+|hehe+|rofl|xd)\b/gi

function matchCase(source: string, replacement: string): string {
  if (/^I\b/.test(replacement) || /^[A-Z][a-z]+day$/.test(replacement)) return replacement
  if (source.length > 1 && source === source.toUpperCase() && /[A-Z]/.test(source)) return replacement.toUpperCase()
  if (source[0] === source[0].toUpperCase() && /[A-Z]/.test(source[0])) return replacement[0].toUpperCase() + replacement.slice(1)
  return replacement
}

function expandShorthand(text: string): string {
  return text.replace(/(^|[^\p{L}\p{N}'’])([\p{L}\p{N}]+)(?=$|[^\p{L}\p{N}'’])/gu, (whole, before: string, word: string) => {
    const lower = word.toLowerCase()
    // Single letters are only shorthand in lower case ("u" yes, "U" no), and "i" always is.
    if (lower.length === 1 && lower !== 'i' && word !== lower) return whole
    const swap = SHORTHAND[lower]
    return swap ? before + matchCase(word, swap) : whole
  })
}

/** Spacing, repeated punctuation, capital letters at the start of sentences, a full stop at the end. */
function tidy(text: string): string {
  let t = text
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/([!?]){2,}/g, '$1')
    .replace(/\?!|!\?/g, '?')
    .replace(/([!?])\.+/g, '$1')
    .replace(/\.{4,}/g, '…')
    .replace(/,{2,}/g, ',')
    .replace(/([,;:])(?=[^\s\d])/g, '$1 ')
    .replace(/([.!?])(?=[A-Za-z])/g, '$1 ')
    .replace(/\bi\b/g, 'I')
    .replace(/'/g, '’')
    .trim()
  // Capitalise the start of each sentence and line.
  t = t.replace(/(^|[.!?]\s+|\n)(\p{Ll})/gu, (_, lead: string, letter: string) => lead + letter.toUpperCase())
  if (t && !/[.!?…:)"”]$/.test(t) && !/\p{Extended_Pictographic}$/u.test(t)) {
    t += looksLikeQuestion(t) ? '?' : '.'
  }
  return t
}

function looksLikeQuestion(sentence: string): boolean {
  const last = sentence.split(/[.!?]\s+/).pop() ?? sentence
  return /^(can|could|would|will|shall|should|do|does|did|is|are|was|were|have|has|what|when|where|who|why|how|which|any chance|may)\b/i.test(
    last.trim(),
  )
}

/** "hey sry cant make it" → split the greeting and the apology into their own sentences. */
function shapeSentences(text: string): string {
  return text
    .replace(/^(hey|hi|hello|hiya|yo)\s+(?=\S)/i, (_, hi: string) => `${hi}, `)
    .replace(/^(hey|hi|hello|hiya|yo),\s+(sorry|thanks)/i, (_, hi: string, word: string) => `${hi}! ${word}`)
    .replace(/\b(sorry),?\s+(I|we)\b/gi, (_, sorry: string, who: string) => `${sorry}, ${who}`)
    .replace(/\b(sorry)\s+(can’t|cannot|won’t)\b/gi, (_, sorry: string, verb: string) => `${sorry}, I ${verb.toLowerCase()}`)
    .replace(/\s*,\s*(can|could|would|shall)\s+(we|you|I)\b/gi, (_, modal: string, who: string) => `. ${modal} ${who}`)
    .replace(/[\s,.]+(my bad|my fault|soz)\b[.!]*/gi, (_, __, offset: number, whole: string) =>
      /\bsorry\b/i.test(whole.slice(0, offset)) ? '' : '. Sorry about that.',
    )
}

function fixGrammar(text: string): string {
  return tidy(expandShorthand(text))
}

function polish(text: string): string {
  let t = fixGrammar(shapeSentences(expandShorthand(text)))
  t = t
    .replace(/^Hey[,!]?\s*/i, 'Hi! ')
    .replace(/^Yo[,!]?\s*/i, 'Hi! ')
    .replace(/\bcan’t make it\b/gi, 'can’t make it')
    .replace(/\bdo (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\?/g, 'do $1 instead?')
    .replace(/(^|[.!?]\s+)Can (we|you|I)\b/g, '$1Could $2')
    .replace(LAUGHS, '')
    .replace(/\bSorry about that\. Sorry about that\./g, 'Sorry about that.')
    .replace(/\. Sorry about that\.$/, '. Sorry about that!')
  return tidy(t)
}

function shorter(text: string): string {
  let t = polish(text)
  t = t
    .replace(/^(Hi|Hello|Hey)[!,.]?\s+/i, '')
    .replace(/\s*Sorry about that[.!]/gi, '')
    .replace(FILLERS, '')
    .replace(/\bI’m sorry,?\s*/gi, 'Sorry, ')
    .replace(/\bI (can’t|cannot) make it\b/gi, 'can’t do')
    .replace(/\bcan’t make it\b/gi, 'can’t do')
    .replace(/\bCould we do (.+?) instead\?/gi, '$1 instead?')
    .replace(/\bWould it be possible to\b/gi, 'Can we')
    .replace(/\bI was wondering if\b/gi, 'Could')
    .replace(/\bin order to\b/gi, 'to')
    .replace(/\bat this point in time\b/gi, 'now')
    .replace(/\bdue to the fact that\b/gi, 'because')
    .replace(/\bas soon as possible\b/gi, 'ASAP')
    .replace(/\bplease let me know\b/gi, 'let me know')
    .replace(/\bThank you so much\b/gi, 'Thanks')
    .replace(/\bThank you\b/g, 'Thanks')
  // Keep the sentences that carry the message: drop pure pleasantries when there are several.
  const sentences = t.split(/(?<=[.!?])\s+/).filter(Boolean)
  const kept = sentences.length > 2 ? sentences.filter((s) => !/^(hope (you|you’re|all)|how are you|thanks( again)?[.!]$)/i.test(s)) : sentences
  return tidy(kept.join(' '))
}

const FORMAL_SWAPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcan’t\b/gi, 'cannot'],
  [/\bwon’t\b/gi, 'will not'],
  [/\bdon’t\b/gi, 'do not'],
  [/\bdoesn’t\b/gi, 'does not'],
  [/\bdidn’t\b/gi, 'did not'],
  [/\bisn’t\b/gi, 'is not'],
  [/\baren’t\b/gi, 'are not'],
  [/\bwasn’t\b/gi, 'was not'],
  [/\bhaven’t\b/gi, 'have not'],
  [/\bcouldn’t\b/gi, 'could not'],
  [/\bwouldn’t\b/gi, 'would not'],
  [/\bI’m\b/g, 'I am'],
  [/\bI’ve\b/g, 'I have'],
  [/\bI’ll\b/g, 'I will'],
  [/\bI’d\b/g, 'I would'],
  [/\bit’s\b/gi, 'it is'],
  [/\bthat’s\b/gi, 'that is'],
  [/\blet’s\b/gi, 'let us'],
  [/\bwe’re\b/gi, 'we are'],
  [/\byou’re\b/gi, 'you are'],
  [/\bthey’re\b/gi, 'they are'],
  [/\bthanks\b/gi, 'thank you'],
  [/\byeah\b|\byep\b|\byup\b/gi, 'yes'],
  [/\bnope\b/gi, 'no'],
  [/\bokay\b/gi, 'all right'],
  [/\bget back to you\b/gi, 'follow up with you'],
  [/\bASAP\b/g, 'as soon as possible'],
  [/\bstuff\b/gi, 'items'],
  [/\bguys\b/gi, 'everyone'],
  [/\bawesome\b|\bcool\b/gi, 'great'],
  [/\bSorry\b/g, 'I apologise'],
  [/\bsorry\b/g, 'I apologise'],
]

function formal(text: string): string {
  let t = polish(text)
  t = t.replace(/^(Hi|Hey|Hiya|Yo)[!,.]?\s+/i, 'Hello, ').replace(LAUGHS, '').replace(/\s*\p{Extended_Pictographic}️?/gu, '')
  for (const [pattern, swap] of FORMAL_SWAPS) t = t.replace(pattern, (m) => matchCase(m, swap))
  t = t
    .replace(/\bI apologise, I\b/g, 'I apologise, but I')
    .replace(/\bI apologise about that\b/gi, 'I apologise for the inconvenience')
    .replace(/^Hello, I apologise/i, 'Hello. I apologise')
    .replace(/\bCould we do (.+?) instead\?/g, 'Would $1 suit you instead?')
  return tidy(t)
}

function friendlier(text: string): string {
  let t = polish(text)
  if (!/^(Hi|Hello|Hey)\b/i.test(t)) t = `Hi! ${t}`
  t = t
    .replace(/^Hello[,.]?\s*/i, 'Hi! ')
    .replace(/^Hi[,.]\s*/i, 'Hi! ')
    .replace(/\bSorry, I\b/g, 'So sorry, I')
    .replace(/\bThank you\b/g, 'Thanks so much')
    .replace(/\bthanks\b/g, 'thanks so much')
  const asks = /\?$/.test(t) || /\b(could|can|would) you\b/i.test(t)
  if (asks && !/thanks/i.test(t)) t = `${t} Thanks!`
  else if (!/[!🙂😊]$/u.test(t)) t = `${t.replace(/\.$/, '')}! 🙂`
  return t.replace(/\s+/g, ' ').trim()
}

/** Picks a style from someone's own description of it. */
export function styleFrom(words: string): Exclude<WriteStyle, 'own'> {
  const w = words.toLowerCase()
  if (/\b(short|shorter|brief|concise|tight|less)\b/.test(w)) return 'shorter'
  if (/\b(formal|professional|polite|business|boss|work)\b/.test(w)) return 'formal'
  if (/\b(friendl|warm|casual|kind|nice|fun|chill)\w*/.test(w)) return 'friendlier'
  if (/\b(grammar|spelling|typos?|correct)\b/.test(w)) return 'grammar'
  return 'polish'
}

export function rewrite(text: string, style: WriteStyle, own = ''): string {
  const source = text.trim()
  if (!source) return ''
  switch (style === 'own' ? styleFrom(own) : style) {
    case 'grammar':
      return fixGrammar(source)
    case 'shorter':
      return shorter(source)
    case 'formal':
      return formal(source)
    case 'friendlier':
      return friendlier(source)
    default:
      return polish(source)
  }
}
