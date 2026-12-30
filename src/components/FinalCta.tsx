import { useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { useInView } from '../lib/inview'
import { useCurrency } from '../lib/currency'
import { onPhone } from '../lib/device'
import { yearly } from '../launch/Plans'
import { TRIAL_DAYS } from '../launch/config'
import { PcLinkJump, TrialLink } from './Cta'
import './FinalCta.css'

/** The last word on the page: one line, one button, a ghost that cheers when you press it. */
export function FinalCta() {
  const [ref, live] = useInView<HTMLDivElement>(0.4)
  const [cheers, setCheers] = useState(0)
  const currency = useCurrency()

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
            {TRIAL_DAYS} days free, then from {yearly(currency).perMonth} a month, billed yearly. Cancel anytime.
          </p>
        </div>
        {onPhone ? <PcLinkJump placement="final" className="btn finalcta__btn" /> : <TrialLink
          placement="final"
          className="btn finalcta__btn"
          onPointerEnter={() => setCheers((n) => n + 1)}
        />}
      </div>
    </section>
  )
}
