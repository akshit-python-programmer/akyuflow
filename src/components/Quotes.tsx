import { site } from '../site.config'
import './Quotes.css'

/** Up to three things real people said about Akyu (site.quotes), or nothing at all. */
export function Quotes({ className = '' }: { className?: string }) {
  const quotes = site.quotes.slice(0, 3)
  if (quotes.length === 0) return null
  return <div className={`quotes ${className}`}>
    {quotes.map(q => <figure className="quote" key={q.name + q.words}>
      <blockquote><p>“{q.words}”</p></blockquote>
      <figcaption>{q.name}, {q.does}{q.gotItFree && <span>Got Akyu free to try</span>}</figcaption>
    </figure>)}
  </div>
}
