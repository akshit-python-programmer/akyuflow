import { useId, useState } from 'react'
import { INK } from '../ghost/sprite'
import { siteHref } from '../lib/audience'
import { PixelArt } from './PixelArt'
import './Privacy.css'

/*
  "Kind by design": the three promises, and exactly what leaves the computer.

  Every statement here was checked against the app (28 November 2026):
    - the activity log is off until turned on, kept 30 days, never synced;
    - Akyu takes no screenshots; it reads text only when you select it and
      press Fix my message or Ask about this, and puts the clipboard back;
    - what you ask, with a short snapshot of your day, goes to the cloud AI;
    - during a focus session, only a window the on-device check can't judge is
      sent (its title and the task) for an AI check;
    - voice is transcribed in the cloud, or on the computer in Privacy mode;
    - tasks, notes, calendar and focus sessions sync to the signed-in account.
  Keep this in step with the FAQ and the Privacy page.
*/

const LOCK_ROWS = [
  '...#####...',
  '..##...##..',
  '..#.....#..',
  '..#.....#..',
  '###########',
  '#ooooooooo#',
  '#oooo#oooo#',
  '#oooo#oooo#',
  '#ooooooooo#',
  '###########',
]
const LOCK_COLORS = { '#': INK, o: '#5fe3c0' }

const HEART_ROWS = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
const HEART_COLORS = { '#': '#ff8fa8' }

const HAND_ROWS = ['..#.#.#..', '..#.#.#.#', '#.#.#.#.#', '#########', '#########', '.#######.', '..#####..']
const HAND_COLORS = { '#': '#b9b0ff' }

const PROMISES = [
  {
    title: 'No guilt. No streaks. No red.',
    body: 'Nothing turns red for being late. Unfinished tasks roll over by themselves. Celebrations come from finishing things, never from just showing up.',
    art: <PixelArt rows={HEART_ROWS} colors={HEART_COLORS} />,
  },
  {
    title: 'You stay in charge.',
    body: 'Akyu suggests; you press Apply. It never sends, submits or deletes anything on its own, and one Undo takes back a whole change.',
    art: <PixelArt rows={HAND_ROWS} colors={HAND_COLORS} />,
  },
  {
    title: 'Your screen stays yours.',
    body: 'Akyu takes no screenshots. The activity log is off until you turn it on, and it never leaves your computer.',
    art: <PixelArt rows={LOCK_ROWS} colors={LOCK_COLORS} />,
  },
]

export function Privacy() {
  const [open, setOpen] = useState(false)
  const detailId = useId()

  return (
    <section className="section privacy" id="privacy" data-recap="Kind by design">
      <div className="wrap">
        <header className="sechead sechead--center" data-reveal>
          <p className="kicker pixel">
            <b>10</b>
            <span>Kind by design</span>
          </p>
          <h2>Built to be on your side.</h2>
        </header>

        <ul className="privacy__promises">
          {PROMISES.map((promise) => (
            <li key={promise.title} className="privacy__promise" data-reveal>
              <span className="privacy__icon" aria-hidden="true">
                {promise.art}
              </span>
              <h3>{promise.title}</h3>
              <p className="soft">{promise.body}</p>
            </li>
          ))}
        </ul>

        <div className="privacy__more" data-reveal>
          <button
            type="button"
            className="privacy__toggle"
            aria-expanded={open}
            aria-controls={detailId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Hide the details' : 'See exactly what leaves your computer'}
            <span className="privacy__chev" aria-hidden="true" />
          </button>
        </div>

        <div className="privacy__grid" id={detailId} hidden={!open}>
          <div className="privacy__part">
            <p className="privacy__kind pixel">Stays on your computer</p>
            <ul className="ticks">
              <li>
                <strong>The activity log</strong> (which app and window title were in front), if you turn it on. Kept 30
                days. Pause it, use private mode, list apps it must never note, or delete it all.
              </li>
              <li>
                <strong>Your clipboard.</strong> Fix my message borrows it for a moment and puts it straight back.
              </li>
              <li>
                <strong>What you teach drift detection,</strong> and which nudges you answered.
              </li>
            </ul>
          </div>

          <div className="privacy__part">
            <p className="privacy__kind privacy__kind--ask pixel">Leaves your computer, and when</p>
            <ul className="ticks">
              <li>
                <strong>When you ask Akyu something:</strong> your words, with a short picture of your day (open tasks
                and calendar), go to a cloud AI to write the answer.
              </li>
              <li>
                <strong>When you press a writing shortcut:</strong> only the text you selected.
              </li>
              <li>
                <strong>During a focus session:</strong> if the check on your computer can’t tell whether a window fits your
                task, its title and the task go for a quick AI check.
              </li>
              <li>
                <strong>When you talk:</strong> your voice is turned into words in the cloud, or on your computer in Privacy
                mode.
              </li>
              <li>
                <strong>Your tasks, notes and calendar</strong> sync to your account, so every computer stays in step.
              </li>
            </ul>
            <p className="small soft">
              The <a href={siteHref('privacy/')}>privacy page</a> has the full detail.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
