/**
 * Akyu on the page: small and calm, above everything else in the app. Drag it
 * anywhere and it snaps to the nearest edge. Press it to talk. It hides itself
 * when something goes full screen, and its body is the timer.
 */

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { hideForAnHour, showGhost, snoozeNudges, togglePause } from '../model/focus'
import { setState, useAppState } from '../model/store'
import { closePanel, openPanel, setUi, useUi } from '../model/ui'
import { Bubble } from './Bubble'
import { ghostLook, useNow } from './look'
import { canFloat, closeFloating, openFloating } from './pip'

function useFullscreen(): boolean {
  const [full, setFull] = useState(false)
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  return full
}

/** Replays a wave every few seconds while something waits for an answer. */
export function usePulse(active: boolean, ms = 6000): number {
  const [pulse, setPulse] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setPulse((p) => p + 1), ms)
    return () => window.clearInterval(timer)
  }, [active, ms])
  return pulse
}

export function Ghost() {
  const state = useAppState()
  const ui = useUi()
  const settings = state.settings
  const now = useNow(1000)
  const fullscreen = useFullscreen()
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const [menu, setMenu] = useState(false)
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const hidden = state.hiddenUntil > now
  const asking = state.focus?.phase === 'timeup' || state.focus?.phase === 'breakover' || ui.bubble?.kind === 'nudge'
  const pulse = usePulse(asking)
  const look = ghostLook(state, ui, now, pulse)

  // A celebration or wave plays once; then the ghost goes back to what it was doing.
  useEffect(() => {
    if (!ui.reaction) return
    const timer = window.setTimeout(() => setUi({ reaction: null }), 3200)
    return () => window.clearTimeout(timer)
  }, [ui.reaction])

  useEffect(() => {
    if (!menu) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return
      if (event instanceof MouseEvent && (event.target as Element).closest('.a-ghost__menu, .a-ghost__more')) return
      setMenu(false)
    }
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', close)
    }
  }, [menu])

  if (fullscreen) return null
  if (hidden) {
    return (
      <button type="button" className="a-ghost-peek" onClick={showGhost} aria-label="Show Akyu again">
        <GhostSprite unit={2} level={look.level} tone={settings.tone} mood="rest" />
      </button>
    )
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    start.current = { x: event.clientX, y: event.clientY, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const s = start.current
    if (!s) return
    if (!s.moved && Math.hypot(event.clientX - s.x, event.clientY - s.y) < 5) return
    s.moved = true
    setDrag({ x: event.clientX, y: event.clientY })
  }
  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const s = start.current
    start.current = null
    if (!s) return
    if (!s.moved) {
      if (ui.panel === 'talk') closePanel()
      else openPanel('talk')
      return
    }
    setDrag(null)
    const side = event.clientX < window.innerWidth / 2 ? 'left' : 'right'
    const y = Math.max(0.04, Math.min(0.96, event.clientY / window.innerHeight))
    setState((st) => ({ ...st, settings: { ...st.settings, ghostSide: side, ghostY: y } }))
    setUi({ reaction: { name: 'land', n: Date.now() } })
  }

  const side = settings.ghostSide
  const above = settings.ghostY > 0.4
  const style = drag
    ? { left: drag.x - 48, top: drag.y - 52, right: 'auto' }
    : { [side]: 18, top: `calc(${settings.ghostY} * (100dvh - 9rem) + 0.5rem)` }

  return (
    <aside
      className="a-ghost"
      data-side={side}
      data-above={above ? '' : undefined}
      data-dragging={drag ? '' : undefined}
      style={style}
      aria-label="Akyu"
    >
      {!drag && (ui.bubble || state.focus?.phase === 'timeup' || state.focus?.phase === 'breakover') && (
        <div className="a-ghost__bubble">
          <Bubble />
        </div>
      )}

      {look.label && (
        <p className="a-ghost__read">
          <span className="a-ghost__task">{look.label}</span>
          {look.time && <b className="pixel">{look.time}</b>}
        </p>
      )}

      <button
        type="button"
        className="a-ghost__body"
        aria-label={ui.panel === 'talk' ? 'Close the conversation with Akyu' : 'Talk to Akyu'}
        aria-expanded={ui.panel === 'talk'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null
          setDrag(null)
        }}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu(true)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            if (ui.panel === 'talk') closePanel()
            else openPanel('talk')
          }
        }}
      >
        <GhostSprite
          unit={3}
          tone={settings.tone}
          level={look.level}
          mood={look.mood}
          anim={drag ? 'held' : look.anim}
          then={look.then}
          playKey={look.playKey}
          voice={ui.voice}
        />
        <span className="a-ghost__shadow" />
      </button>

      <button
        type="button"
        className="a-ghost__more"
        aria-label="Akyu menu"
        aria-expanded={menu}
        onClick={() => setMenu((m) => !m)}
      >
        ⋯
      </button>

      {menu && (
        <div className="a-ghost__menu" role="menu">
          {state.focus && (state.focus.phase === 'focus' || state.focus.phase === 'paused') && (
            <button type="button" role="menuitem" onClick={() => (togglePause(), setMenu(false))}>
              {state.focus.phase === 'focus' ? 'Pause timer' : 'Resume timer'}
            </button>
          )}
          {canFloat() && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false)
                if (ui.pipOpen) closeFloating()
                else void openFloating()
              }}
            >
              {ui.pipOpen ? 'Bring Akyu back in here' : 'Float above other windows'}
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => (snoozeNudges(30), setMenu(false))}>
            Snooze nudges for 30 min
          </button>
          <button type="button" role="menuitem" onClick={() => (hideForAnHour(), setMenu(false))}>
            Hide for an hour
          </button>
          <div className="a-ghost__tints" role="group" aria-label="Tint the ghost">
            {(['mint', 'peach', 'lilac'] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                className="a-swatch"
                data-tone={tone}
                aria-pressed={settings.tone === tone}
                aria-label={tone}
                onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, tone } }))}
              />
            ))}
          </div>
        </div>
      )}
    </aside>
  )
}
