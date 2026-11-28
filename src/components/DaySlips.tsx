import { copy } from '../lib/copy'
import { PlanDemo } from './PlanDemo'
import './DaySlips.css'

/**
 * "Plans your day": the interactive plan demo, and the three planner moves
 * people use most. The recap that used to sit here has its own chapter now.
 */

const EXTRAS: ReadonlyArray<{ title: string; body: string; example: string }> = [
  {
    title: 'Drag it onto the day',
    body: 'Drop a task on the calendar to give it a time, then move or stretch the block in five-minute steps.',
    example: 'Report  ▸  2:00 – 3:30 pm',
  },
  {
    title: 'Replan from now',
    body: 'Something ran long? Unfinished work moves forward around your fixed events. You see it before you Apply.',
    example: 'Running behind · Replan',
  },
  {
    title: 'Quick add that gets you',
    body: 'Type it the way you think it. Akyu picks out the day, the time and the tag.',
    example: 'call mum tmr 6pm #family',
  },
]

export function DaySlips() {
  const c = copy()

  return (
    <section className="section slips" id="slips" data-recap="Plan and replan">
      <div className="wrap">
        <header className="sechead" data-reveal>
          <p className="kicker pixel">
            <b>03</b>
            <span>Plans your day</span>
          </p>
          <h2>{c.plan.title}</h2>
          <p className="lede slips__lede">{c.plan.lede}</p>
        </header>

        <div className="slips__demo" data-reveal>
          <PlanDemo />
        </div>

        <ul className="slips__extras">
          {EXTRAS.map((extra) => (
            <li key={extra.title} className="slips__extra" data-reveal>
              <p className="slips__example pixel notch">{extra.example}</p>
              <h3>{extra.title}</h3>
              <p className="small soft">{extra.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
