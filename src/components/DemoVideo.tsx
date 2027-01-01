import { useEffect, useMemo, useRef, useState } from 'react'
import { useInView } from '../lib/inview'
import { track } from '../lib/track'
import { site } from '../site.config'
import { PixelBox } from './PixelBox'
import './Demo.css'

export interface Line {
  /** Seconds into public/demo.mp4. The line stays up until the next one. */
  at: number
  who: 'you' | 'akyu' | 'note'
  text: string
}

/** What is said and done in public/demo.mp4. The quoted lines are the words in its sound track. */
const LINES: readonly Line[] = [
  { at: 0, who: 'you', text: 'Tonight, physics problem solving, then chemistry notes. And I still owe my group a reply.' },
  { at: 3.85, who: 'akyu', text: 'Reply to project group now, ten minutes, before the 10 PM call.' },
  { at: 7.73, who: 'note', text: 'Messy lab report? Tidied on the spot.' },
  { at: 10.57, who: 'note', text: 'Physics homework…' },
  { at: 11.97, who: 'note', text: '…then cat videos.' },
  { at: 13.12, who: 'akyu', text: 'Is this helping Reply to project group, or a small detour?' },
  { at: 15.98, who: 'note', text: 'Back to the homework.' },
]

/** One line of the conversation, with who said it. */
export function Spoken({ line }: { line: Line }) {
  if (line.who === 'note') return <>{line.text}</>
  return (
    <>
      <b className={`demo__who demo__who--${line.who} pixel`}>{line.who === 'akyu' ? 'Akyu' : 'You'}</b> “{line.text}”
    </>
  )
}

/** Drawn on a 12 by 12 grid, like the ghost. */
const ICONS = {
  silent: 'M1 4h2v4H1zM3 3h2v6H3zM5 1h1v10H5zM8 4h1v1H8zM11 4h1v1h-1zM9 5h2v2H9zM8 7h1v1H8zM11 7h1v1h-1z',
  loud: 'M1 4h2v4H1zM3 3h2v6H3zM5 1h1v10H5zM8 4h1v4H8zM10 2h1v8h-1z',
  pause: 'M2 1h3v10H2zM7 1h3v10H7z',
  play: 'M2 1h2v10H2zM4 2h2v8H4zM6 3h2v6H6zM8 5h2v2H8z',
}

export const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

/**
 * The real app on a real Windows desktop, recorded, moving in on Akyu only while it speaks. It
 * loops silently while it is on screen, unless the visitor asked for less motion. Most words in it
 * are too small to read at this size, so what is said is also shown beside it: through `onLine`
 * when something else shows it, or under the frame.
 */
export function DemoVideo({ onLine }: { onLine?: (line: Line) => void }) {
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [frame, inView] = useInView<HTMLDivElement>(0.25)
  const video = useRef<HTMLVideoElement>(null)
  const shown = useRef<Line | null>(null)
  const [line, setLine] = useState<Line>(LINES[0])
  const [sound, setSound] = useState(false)
  /** What the visitor asked for. Off screen it waits too, so it never talks to an empty room. */
  const [paused, setPaused] = useState(calm)
  const playing = inView && !paused

  useEffect(() => {
    const el = video.current
    if (!el) return
    if (!playing) {
      el.pause()
      return
    }
    // Some phones refuse to start a video by themselves (low power mode): show Play instead.
    el.play().catch((error: DOMException) => {
      if (error.name === 'NotAllowedError') setPaused(true)
    })
    const timer = window.setInterval(() => {
      const next = LINES.findLast((l) => l.at <= el.currentTime + 0.05) ?? LINES[0]
      if (next === shown.current) return
      shown.current = next
      setLine(next)
      onLine?.(next)
    }, 80)
    return () => window.clearInterval(timer)
  }, [playing, onLine])

  function toggleSound() {
    const el = video.current
    if (!el) return
    el.muted = sound
    setSound(!sound)
    if (sound) return
    track('demo_sound')
    el.currentTime = 0 // the talking comes first
    setPaused(false)
  }

  return (
    <figure className="demo">
      <PixelBox shadow className="demo__frame">
        <div className="demo__screen" ref={frame}>
          <video
            ref={video}
            className="demo__video"
            src={site.demoVideo.src}
            poster={site.demoVideo.poster || undefined}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Akyu on a Windows desktop. Someone talks to the ghost over their chemistry notes and it answers out loud, then tidies a lab report. When they drift from a physics PDF to cat videos, it asks if that is helping."
          />
          <div className="demo__buttons">
            <button type="button" className="demo__button notch" onClick={toggleSound}>
              <Icon name={sound ? 'loud' : 'silent'} />
              {sound ? 'Mute' : 'Unmute'}
            </button>
            <button
              type="button"
              className="demo__button notch"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? 'Play the video' : 'Pause the video'}
            >
              <Icon name={paused ? 'play' : 'pause'} />
            </button>
          </div>
        </div>
      </PixelBox>
      <figcaption className="demo__real small soft">
        {!onLine && (
          <p className="demo__line">
            <Spoken line={line} />
          </p>
        )}
        <p>
          The real app on a Windows desktop, at double speed. Waits are cut and the voices were added after. A real
          nudge comes after 2 to 10 minutes.
        </p>
      </figcaption>
    </figure>
  )
}
