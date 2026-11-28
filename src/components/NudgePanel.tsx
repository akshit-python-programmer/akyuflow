import { useState, type ReactNode } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import type { Mood } from '../ghost/sprite'
import type { Choice } from '../lib/visit'
import { Glass } from './Glass'
import './NudgePanel.css'

/**
 * Akyu's two answers, as in the app: same size, same weight, neither is the wrong one.
 * A break is a quiet link beside "Why?", so it is there without shouting.
 */
export const CHOICES: ReadonlyArray<{ id: Choice; label: string }> = [
  { id: 'back', label: 'Back to task' },
  { id: 'part', label: 'This is part of the task' },
]

export const BREAK_LABEL = '5-min break'

interface NudgePanelProps {
  /** What the ghost says. */
  line: ReactNode
  onChoose?: (choice: Choice) => void
  /** Marks one answer as the one picked. */
  chosen?: Choice | null
  /** A picture of the nudge rather than a working one: no real buttons. */
  decorative?: boolean
  /** In a decorative panel, shows one button mid-press. */
  pressed?: Choice | null
  /** What "Why?" says. Without it the link is left out of a working panel. */
  why?: string
  mood?: Mood
  className?: string
}

export function NudgePanel({
  line,
  onChoose,
  chosen = null,
  decorative = false,
  pressed = null,
  why,
  mood = 'idle',
  className = '',
}: NudgePanelProps) {
  const [asked, setAsked] = useState(false)

  return (
    <Glass className={`nudge ${className}`} radius={24}>
      <div className="nudge__say">
        <GhostSprite className="nudge__ghost" level={0.55} mood={mood} bob />
        <p className="nudge__line pixel">{line}</p>
      </div>
      {decorative ? (
        <>
          <div className="nudge__choices">
            {CHOICES.map((choice) => (
              <span
                key={choice.id}
                className="nudge__btn"
                data-choice={choice.id}
                data-pressed={pressed === choice.id ? '' : undefined}
              >
                {choice.label}
              </span>
            ))}
          </div>
          <p className="nudge__links">
            <span>{BREAK_LABEL}</span>
            <span>Why?</span>
            <span>Not now</span>
          </p>
        </>
      ) : (
        <>
          <div className="nudge__choices" role="group" aria-label="Answer Akyu">
            {CHOICES.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="nudge__btn"
                data-choice={choice.id}
                aria-pressed={chosen === null ? undefined : chosen === choice.id}
                onClick={() => onChoose?.(choice.id)}
              >
                {choice.label}
              </button>
            ))}
          </div>
          <p className="nudge__links">
            <button type="button" onClick={() => onChoose?.('break')}>
              {BREAK_LABEL}
            </button>
            {why && (
              <button type="button" aria-expanded={asked} onClick={() => setAsked((a) => !a)}>
                Why?
              </button>
            )}
          </p>
          {why && asked && <p className="nudge__why small">{why}</p>}
        </>
      )}
    </Glass>
  )
}
