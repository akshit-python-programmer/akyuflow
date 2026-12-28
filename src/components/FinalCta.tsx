import { useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { useInView } from '../lib/inview'
import { onPhone } from '../lib/device'
import { track } from '../lib/track'
import { YEARLY_PER_MONTH } from '../launch/Plans'
import { TRIAL_DAYS } from '../launch/config'
import { PcLinkJump } from './Cta'
import './FinalCta.css'

/** The last word on the page: one line, one button, a ghost that cheers when you press it. */
export function FinalCta() {
  const [ref, live] = useInView<HTMLDivElement>(0.4)
  const [cheers, setCheers] = useState(0)

  return (
    <section className="finalcta" id="start" data-recap="the end">
      <div className="wrap finalcta__in" ref={ref}>
        <span className="finalcta__ghost" aria-hidden="true">
          <GhostSprite
            mood="happy"
            anim={live ? (cheers > 0 ? 'celebrateBig' : 'idle') : undefined}
            then="idle"
            playKey={cheers}
          />
        </span>
        <div className="finalcta__copy">
          <h2>Give your day a little ghost.</h2>
          <p>
            Your next focus session could start in a couple of minutes. {TRIAL_DAYS} days free, then from
            ${YEARLY_PER_MONTH} a month, billed yearly. Cancel anytime.
          </p>
        </div>
        {onPhone ? <PcLinkJump placement="final" className="btn finalcta__btn" /> : <a
          className="btn finalcta__btn"
          href="#plans"
          onPointerEnter={() => setCheers((n) => n + 1)}
          onClick={() => track('cta_click', { cta: 'plans', placement: 'final' })}
        >
          <span className="btn__face">Start your free trial</span>
        </a>}
      </div>
    </section>
  )
}
