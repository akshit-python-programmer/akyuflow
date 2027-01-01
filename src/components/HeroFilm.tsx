import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { onPhone } from '../lib/device'
import { useInView } from '../lib/inview'
import { track } from '../lib/track'
import { marksPassed } from '../lib/watched'
import { site } from '../site.config'
import { PcLinkJump, TrialLink } from './Cta'
import { Icon } from './DemoVideo'
import { PixelBox } from './PixelBox'
import './HeroFilm.css'

/** Less motion was asked for, or data is being saved: the loop waits for a press. */
function wantsStill(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(connection?.saveData)
}

/**
 * The film on the home page, in two layers: twelve silent seconds that loop in the page, and the
 * whole film with sound, which opens over the page when asked for. The small frame grows into the
 * big one where the browser can do that.
 */
export function HeroFilm() {
  const still = useMemo(wantsStill, [])
  const [frame, inView] = useInView<HTMLDivElement>(0.25)
  const loop = useRef<HTMLVideoElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const theatre = useRef<HTMLDialogElement>(null)
  const furthest = useRef(0)
  const [paused, setPaused] = useState(still)
  const [open, setOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const looping = inView && !paused && !open

  useEffect(() => {
    const el = loop.current
    if (!el) return
    if (!looping) {
      el.pause()
      return
    }
    // Some phones refuse to start a video by themselves (low power mode): show Play instead.
    el.play().catch((error: DOMException) => {
      if (error.name === 'NotAllowedError') setPaused(true)
    })
  }, [looping])

  /** Changes the page, letting the small frame grow into the big one (or back). */
  function morph(change: () => void) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm || !document.startViewTransition) change()
    else document.startViewTransition(change)
  }

  /** Starts it from the top. Called straight from the click, because sound is only allowed then. */
  function playFilm() {
    const el = film.current
    if (!el) return
    el.currentTime = 0
    setEnded(false)
    // If the browser still says no, its own Play button is there to press.
    el.play().catch(() => {})
  }

  function openFilm(from: 'button' | 'picture') {
    track('film_open', { from })
    furthest.current = 0
    playFilm()
    morph(() => {
      flushSync(() => setOpen(true))
      theatre.current?.showModal()
      film.current?.focus() // so the space bar pauses, as in any player
    })
  }

  function closeFilm() {
    film.current?.pause()
    morph(() => {
      theatre.current?.close()
      flushSync(() => setOpen(false))
    })
  }

  function onTime() {
    const el = film.current
    if (!el) return
    for (const percent of marksPassed(furthest.current, el.currentTime, el.duration)) track('film_reached', { percent })
    furthest.current = Math.max(furthest.current, el.currentTime)
  }

  return (
    <figure className="film">
      <PixelBox shadow className="film__frame">
        <div ref={frame} style={{ viewTransitionName: open ? 'none' : 'film' }}>
          <video
            ref={loop}
            className="film__loop"
            src={site.film.loop}
            poster={site.film.poster}
            muted
            loop
            playsInline
            preload="metadata"
            onClick={() => openFilm('picture')}
            aria-label="A silent part of the film. Half an hour runs out while the ghost fills with colour. Then a piano-playing cat takes over from the physics homework, and the ghost asks: Still on Physics problems 1 to 5?"
          />
        </div>
        <div className="film__bar">
          <button type="button" className="film__watch notch" onClick={() => openFilm('button')}>
            <Icon name="play" />
            <span>Watch the film</span>
          </button>
          <span className="film__length small">
            {site.film.seconds} seconds<span className="film__sound">, with sound</span>
          </span>
          <button
            type="button"
            className="film__pause notch"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? 'Play the silent preview' : 'Pause the silent preview'}
          >
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        </div>
      </PixelBox>
      <figcaption className="film__note small soft">
        The real app with sample tasks, sped up. A real nudge comes after 2 to 10 minutes. The narrator and the student
        are AI voices.
      </figcaption>

      <dialog
        ref={theatre}
        className="theatre"
        aria-label="The Akyu film"
        onCancel={(event) => {
          event.preventDefault()
          closeFilm()
        }}
        onClose={() => {
          film.current?.pause()
          setOpen(false)
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeFilm()
        }}
      >
        <div className="theatre__in">
          <button type="button" className="theatre__close notch" onClick={closeFilm}>
            Close
          </button>
          <video
            ref={film}
            className="theatre__film"
            style={{ viewTransitionName: open ? 'film' : 'none' }}
            src={site.film.src}
            controls
            playsInline
            preload="none"
            onTimeUpdate={onTime}
            onPlay={() => setEnded(false)}
            onEnded={() => setEnded(true)}
          >
            <track kind="captions" srcLang="en" label="English" src={site.film.captions} />
          </video>
          <div className="theatre__next">
            <p className="theatre__ask pixel" aria-live="polite">{ended && '“Shall I sit with you tonight?”'}</p>
            <div className="theatre__actions">
              {ended && (
                <button type="button" className="theatre__again" onClick={playFilm}>
                  Watch again
                </button>
              )}
              {onPhone ? (
                <span onClick={closeFilm}>
                  <PcLinkJump placement="film" />
                </span>
              ) : (
                <TrialLink placement="film" className="btn btn--small" />
              )}
            </div>
          </div>
        </div>
      </dialog>
    </figure>
  )
}
