import { useState } from 'react'
import { HeroGhost } from '../ghost/HeroGhost'
import { audience } from '../lib/audience'
import { copy } from '../lib/copy'
import { onPhone } from '../lib/device'
import { track } from '../lib/track'
import { PriceLine } from '../launch/PriceLine'
import { site } from '../site.config'
import { TrialLink } from './Cta'
import { Demo } from './Demo'
import { DemoVideo, Spoken, type Line } from './DemoVideo'
import { HeroFilm } from './HeroFilm'
import { PcLinkForm } from './PcLinkForm'
import { Platforms } from './Platforms'
import './Hero.css'

/** The film speaks about ADHD, so the other wording of the page keeps the recording of the desktop. */
const showFilm = () => Boolean(site.film.src) && audience() === 'adhd'

/** What plays at the top: the film, the recording, or the drawn scene, whichever there is. */
function Moving({ onLine }: { onLine?: (line: Line) => void }) {
  if (showFilm()) return <HeroFilm />
  return site.demoVideo.src ? <DemoVideo onLine={onLine} /> : <Demo />
}

function Headline() {
  const { headline } = copy().hero
  return (
    <h1>
      {headline.lead}
      <span className="hero__mark">{headline.mark}</span>
      {headline.tail}
    </h1>
  )
}

/** What the ghost says by itself. */
function OwnLine() {
  if (!showFilm()) return <>“I'm right here while you work.”</>
  return <>“Got {site.film.seconds} seconds? Watch me work.”</>
}

/** The big ghost and what it says: its own line, or the one being said in the recording. */
function Ghost({ line }: { line?: Line | null }) {
  return (
    <div className="hero__ghost">
      <HeroGhost />
      {line ? (
        <p className={`hero__says hero__says--${line.who}`}>
          <Spoken line={line} />
        </p>
      ) : (
        <p className="hero__says small soft pixel">
          <OwnLine />
        </p>
      )}
    </div>
  )
}

function Price() {
  return (
    <p className="hero__price small soft">
      <PriceLine />
    </p>
  )
}

/** On a phone: what Akyu is, the ghost on top of the film, and the link to open on a PC. The older
 * recording is too small to read on a phone, so that one stays further down. No Store buttons, since
 * nothing can be installed from here. */
function PhoneHero() {
  const film = showFilm()
  return (
    <div className="wrap hero__phone">
      <Headline />
      {film ? (
        <div className="hero__stage" id="demo">
          <Ghost />
          <HeroFilm />
        </div>
      ) : (
        <Ghost />
      )}
      <PcLinkForm placement="hero" id="pc-link" />
      <a
        className="link hero__trial"
        href="#plans"
        onClick={() => track('cta_click', { cta: 'plans', placement: 'hero' })}
      >
        Start your free trial
      </a>
      <p className="hero__sub">{copy().hero.short}</p>
      <Price />
      <Platforms />
      {!film && (
        <div className="hero__demo" id="demo">
          <Moving />
        </div>
      )}
    </div>
  )
}

/** On a computer: the headline and the one button beside the app itself, all on the first screen. */
export function Hero() {
  const [line, setLine] = useState<Line | null>(null)
  return (
    <section className="hero" id="top" data-recap="the top of the page">
      {onPhone ? <PhoneHero /> : <div className="wrap hero__grid">
        <div className="hero__copy">
          <Headline />
          <p className="hero__sub">{copy().hero.short}</p>
          <div className="hero__actions">
            <TrialLink placement="hero" />
          </div>
          <Price />
          <Platforms />
        </div>

        <div className="hero__stage" id="demo">
          <Ghost line={line} />
          <Moving onLine={setLine} />
        </div>
      </div>}
    </section>
  )
}
