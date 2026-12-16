/**
 * Talking to Akyu in the browser: the Web Speech API to hear you, and speech
 * synthesis to answer out loud in a warm voice.
 *
 * Chrome and Edge send speech to their own service to turn it into words;
 * where the browser can do it on the device, Privacy mode asks it to. Firefox
 * cannot listen yet, so the mic button hides and typing still works.
 */

interface RecognitionResult {
  isFinal: boolean
  0: { transcript: string }
}

interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<RecognitionResult>
}

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  processLocally?: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  onaudiostart: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export function canListen(): boolean {
  return typeof window !== 'undefined' && !!recognitionCtor()
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export interface ListenHandlers {
  onPartial(text: string): void
  onFinal(text: string): void
  onEnd(): void
  onError(message: string): void
  onLevel?(level: number): void
}

/** Starts listening; returns a function that stops. Stops by itself after a pause in speech. */
export function listen(handlers: ListenHandlers, options: { privateMode?: boolean } = {}): () => void {
  const Ctor = recognitionCtor()
  if (!Ctor) {
    handlers.onError('This browser can’t listen yet. Type instead, or try Chrome or Edge.')
    handlers.onEnd()
    return () => {}
  }
  const rec = new Ctor()
  rec.lang = navigator.language || 'en-GB'
  rec.continuous = false
  rec.interimResults = true
  if (options.privateMode && 'processLocally' in rec) rec.processLocally = true
  let finalText = ''
  let ended = false
  rec.onresult = (event) => {
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      if (result.isFinal) finalText += result[0].transcript
      else interim += result[0].transcript
    }
    handlers.onPartial((finalText + interim).trim())
    handlers.onLevel?.(0.4 + Math.random() * 0.6)
  }
  rec.onerror = (event) => {
    const messages: Record<string, string> = {
      'not-allowed': 'Akyu needs the microphone. Allow it in the address bar, then try again.',
      'service-not-allowed': 'Speech isn’t available in this browser right now. You can type instead.',
      'no-speech': '',
      aborted: '',
      network: 'Couldn’t reach the browser’s speech service. Check your connection, or type instead.',
      'language-not-supported': 'Your browser can’t understand speech on this device. Turn off Privacy mode, or type instead.',
    }
    const message = messages[event.error] ?? 'I didn’t catch that. Try again, or type it.'
    if (message) handlers.onError(message)
  }
  rec.onend = () => {
    if (ended) return
    ended = true
    handlers.onLevel?.(0)
    if (finalText.trim()) handlers.onFinal(finalText.trim())
    handlers.onEnd()
  }
  try {
    rec.start()
  } catch {
    handlers.onError('The microphone is busy. Try again in a moment.')
    handlers.onEnd()
  }
  return () => {
    try {
      rec.stop()
    } catch {
      /* already stopped */
    }
  }
}

let chosen: SpeechSynthesisVoice | null | undefined

/** A warm voice if the system has one, in the page's language. */
function warmVoice(): SpeechSynthesisVoice | null {
  if (chosen !== undefined) return chosen
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const lang = (navigator.language || 'en').slice(0, 2)
  const local = voices.filter((v) => v.lang.toLowerCase().startsWith(lang))
  const pool = local.length ? local : voices
  const preferred = [/aria/i, /jenny/i, /sonia/i, /libby/i, /natural/i, /google uk english female/i, /samantha/i, /serena/i, /female/i, /google/i]
  for (const pattern of preferred) {
    const hit = pool.find((v) => pattern.test(v.name))
    if (hit) return (chosen = hit)
  }
  return (chosen = pool[0] ?? null)
}

if (canSpeak()) window.speechSynthesis.addEventListener?.('voiceschanged', () => (chosen = undefined))

/** Says something out loud. Calls `onEnd` when it has finished (or could not start). */
export function speak(text: string, handlers: { onStart?(): void; onEnd?(): void; onLevel?(level: number): void } = {}) {
  if (!canSpeak()) {
    handlers.onEnd?.()
    return
  }
  const synth = window.speechSynthesis
  synth.cancel()
  const plain = text.replace(/\p{Extended_Pictographic}️?/gu, '').replace(/\s+/g, ' ').trim()
  const utterance = new SpeechSynthesisUtterance(plain)
  const voice = warmVoice()
  if (voice) utterance.voice = voice
  utterance.rate = 1.02
  utterance.pitch = 1.08
  let flap = 0
  utterance.onstart = () => {
    handlers.onStart?.()
    flap = window.setInterval(() => handlers.onLevel?.(Math.random()), 110)
  }
  utterance.onboundary = () => handlers.onLevel?.(0.6 + Math.random() * 0.4)
  const done = () => {
    window.clearInterval(flap)
    handlers.onLevel?.(0)
    handlers.onEnd?.()
  }
  utterance.onend = done
  utterance.onerror = done
  synth.speak(utterance)
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}
