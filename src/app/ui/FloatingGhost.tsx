/**
 * The ghost in its floating window: the timer, what it is timing, the
 * controls, and anything it needs to ask. It shares the app's state, so a
 * change in either window shows in both.
 */

import { GhostSprite } from '../../ghost/GhostSprite'
import { pauseFocus, resumeFocus, startBreak, startFocus, nextUp, finishFocus, endBreak } from '../model/focus'
import { useAppState } from '../model/store'
import { useUi } from '../model/ui'
import { Bubble } from './Bubble'
import { usePulse } from './Ghost'
import { ghostLook, useNow } from './look'

export function FloatingGhost() {
  const state = useAppState()
  const ui = useUi()
  const now = useNow(1000)
  const focus = state.focus
  const asking = focus?.phase === 'timeup' || focus?.phase === 'breakover' || ui.bubble?.kind === 'nudge'
  const pulse = usePulse(asking)
  const look = ghostLook(state, ui, now, pulse)
  const next = !focus ? nextUp(state) : undefined
  const showBubble = !!ui.bubble || focus?.phase === 'timeup' || focus?.phase === 'breakover'

  return (
    <div className="a-float" data-asking={showBubble ? '' : undefined}>
      {showBubble && (
        <div className="a-float__bubble">
          <Bubble compact />
        </div>
      )}
      <div className="a-float__stage">
        <GhostSprite
          unit={showBubble ? 3 : 4}
          tone={state.settings.tone}
          level={look.level}
          mood={look.mood}
          anim={look.anim}
          then={look.then}
          playKey={look.playKey}
          voice={ui.voice}
        />
      </div>
      <p className="a-float__read">
        <span>{look.label ?? (next ? `Next: ${next.emoji} ${next.title}` : 'Nothing running')}</span>
        {look.time && <b className="pixel">{look.time}</b>}
      </p>
      {!showBubble && (
        <div className="a-float__controls">
          {focus?.phase === 'focus' && (
            <>
              <button type="button" className="a-answer" onClick={pauseFocus}>
                Pause
              </button>
              <button type="button" className="a-answer" onClick={() => finishFocus(true)}>
                Done
              </button>
              <button type="button" className="a-answer" onClick={() => startBreak(5)}>
                Break
              </button>
            </>
          )}
          {focus?.phase === 'paused' && (
            <>
              <button type="button" className="a-answer" onClick={resumeFocus}>
                Resume
              </button>
              <button type="button" className="a-answer" onClick={() => finishFocus(true)}>
                Done
              </button>
            </>
          )}
          {focus?.phase === 'break' && (
            <button type="button" className="a-answer" onClick={endBreak}>
              I’m back
            </button>
          )}
          {!focus && next && (
            <button type="button" className="a-answer" onClick={() => startFocus({ taskId: next.id })}>
              Start {next.title}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
