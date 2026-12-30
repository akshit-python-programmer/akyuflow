import { useEffect, useState, type ReactNode } from 'react'
import { GhostSprite, useReducedMotion } from '../ghost/GhostSprite'
import { siteHref } from '../lib/audience'
import { useInView } from '../lib/inview'
import nudgePicture from '../assets/real-nudge.webp'
import talkPicture from '../assets/real-talk.webp'
import timerPicture from '../assets/real-timer.webp'
import './ThreeThings.css'

/** The timer's ghost drains over ten seconds, standing in for a whole session. */
const DRAIN_MS = 10_000

/** The real timer card, with the ghost emptying beside it as it does on the desktop. */
function TimerArt({ live }: { live: boolean }) {
  const calm = useReducedMotion()
  const [level, setLevel] = useState(0.55)
  useEffect(() => {
    if (!live || calm) return
    const started = performance.now()
    const timer = window.setInterval(
      () => setLevel(1 - ((performance.now() - started) % DRAIN_MS) / DRAIN_MS),
      250,
    )
    return () => window.clearInterval(timer)
  }, [live, calm])
  return (
    <>
      <img src={timerPicture} width="580" height="435" loading="lazy" alt="Akyu’s timer card: Write launch blog post, 58 minutes left." />
      <GhostSprite className="things__timer" level={level} anim={live ? 'focused' : undefined} />
    </>
  )
}

/** What Akyu is for, in three short parts. The rest is on the Features page. */
export function ThreeThings() {
  const [ref, live] = useInView<HTMLUListElement>(0.2)

  const things: ReadonlyArray<{ title: string; body: string; art: ReactNode }> = [
    {
      title: 'It works beside you',
      body: 'Talk to it over whatever you have open, and it answers out loud. Select a paragraph, and it explains it or tidies it.',
      art: <img src={talkPicture} width="640" height="480" loading="lazy" alt="The ghost beside an open PDF, listening. Its bubble shows the words as they are spoken: problem solving, then chemistry notes." />,
    },
    {
      title: 'It brings you back',
      body: 'Drift off during a focus session and it asks one kind question. No streaks, no red, no guilt.',
      art: <img src={nudgePicture} width="640" height="480" loading="lazy" alt="The ghost waves over a video page and asks: Is this helping Reply to project group, or a small detour? Back to task, or a 5-minute break." />,
    },
    {
      title: 'It shows you time',
      body: 'The ghost is your timer, and empties as your time runs down. Tell it what the day holds and it plans that too.',
      art: <TimerArt live={live} />,
    },
  ]

  return (
    <section className="section things" id="does" data-recap="What it does">
      <div className="wrap">
        <h2 data-reveal>Three things, all day long.</h2>
        <ul className="things__grid" ref={ref}>
          {things.map((thing) => (
            <li key={thing.title} data-reveal>
              <div className="things__art card">{thing.art}</div>
              <h3>{thing.title}</h3>
              <p>{thing.body}</p>
            </li>
          ))}
        </ul>
        <p className="things__more">
          <a className="link" href={siteHref('features/')}>
            See everything Akyu does
          </a>
        </p>
      </div>
    </section>
  )
}
