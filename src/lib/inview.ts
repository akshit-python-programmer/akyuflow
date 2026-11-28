import { useEffect, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from '../ghost/GhostSprite'

/**
 * Small helpers for the page's drawn, animated pictures.
 *
 * Every picture plays only while it is on screen, and with reduced motion it
 * shows one still frame that tells the whole story instead.
 */

/** A ref and whether its element is on screen (at least `threshold` of it). */
export function useInView<T extends Element>(threshold = 0.25): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold })
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold])
  return [ref, inView]
}

/**
 * Steps through a short story, one beat at a time, and loops.
 *
 * `beats` are how long each beat lasts, in ms. Returns the beat on show and a
 * counter that goes up each time the story starts again (handy as a React key).
 * While `playing` is false the story waits where it is. With reduced motion it
 * shows `still` and never starts a timer. `restart` changes to begin again at once.
 */
export function useStory(
  beats: readonly number[],
  playing: boolean,
  still: number,
  restart = 0,
): { beat: number; round: number } {
  const calm = useReducedMotion()
  const [state, setState] = useState({ beat: 0, round: 0 })

  useEffect(() => {
    setState((now) => ({ beat: 0, round: now.round + 1 }))
  }, [restart])

  useEffect(() => {
    if (calm || !playing) return
    const timer = window.setTimeout(
      () =>
        setState((now) =>
          now.beat + 1 < beats.length ? { beat: now.beat + 1, round: now.round } : { beat: 0, round: now.round + 1 },
        ),
      beats[state.beat],
    )
    return () => window.clearTimeout(timer)
  }, [calm, playing, state, beats])

  return calm ? { beat: still, round: 0 } : state
}

/**
 * Fades sections up as they arrive. Anything marked `data-reveal` starts a little
 * low and see-through, and settles once it scrolls into view. The hiding only
 * applies once this has run, so the page reads fine without script.
 */
export function useReveal() {
  useEffect(() => {
    const root = document.documentElement
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    root.classList.add('reveal-ready')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-shown', '')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )
    for (const el of document.querySelectorAll('[data-reveal]')) observer.observe(el)
    return () => {
      observer.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [])
}
