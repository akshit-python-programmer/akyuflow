import { useId, useRef, useState, type FormEvent } from 'react'
import { PC_PAGE, requestPcLink, warmPcLink } from '../lib/pclink'
import { track } from '../lib/track'
import { CopyLink } from './CopyLink'
import './PcLinkForm.css'

/**
 * For people on a phone: Akyu runs on a computer, so this emails them its page to open there.
 * It says "Sent" only once the email service has accepted the email.
 */
export function PcLinkForm({ placement, id, email: known = '' }: { placement: string; id?: string; email?: string }) {
  const field = useId()
  const input = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState(known)
  const [news, setNews] = useState(false)
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'invalid' | 'failed'>('idle')
  const [problem, setProblem] = useState('')
  const [saved, setSaved] = useState(false)
  const [sentTo, setSentTo] = useState('')

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (status === 'sending') return
    const to = email.trim()
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) {
      setProblem("That doesn't look like an email address. Check it and try again.")
      setStatus('invalid')
      input.current?.focus()
      return
    }
    setStatus('sending')
    const result = await requestPcLink({ email: to, news, placement, company: trap })
    if (result.ok) {
      setSentTo(to)
      setStatus('sent')
      track('pc_link_sent', { placement, news })
    } else {
      setProblem(result.saved ? "Our email is having trouble. We saved your address and will send the link by hand." : result.message)
      setSaved(result.saved === true)
      setStatus('failed')
      track('pc_link_failed', { placement, saved: result.saved === true })
    }
  }

  if (status === 'sent') {
    return (
      <div className="pclink pclink--sent" id={id} role="status">
        <p>
          <strong>Sent to {sentTo}.</strong>
        </p>
        <p>Open it on your computer. Not there in a minute? Check spam.</p>
        <button type="button" className="pclink__quiet" onClick={() => setStatus('idle')}>
          Use a different email
        </button>
      </div>
    )
  }

  const wrong = status === 'invalid' || status === 'failed'
  const mailSelf = `mailto:${encodeURIComponent(email.trim()).replace('%40', '@')}?subject=${encodeURIComponent('Akyu: open on my computer')}&body=${encodeURIComponent(PC_PAGE)}`
  return (
    <form className="pclink" id={id} onSubmit={(event) => void onSubmit(event)} noValidate>
      <label className="pclink__label" htmlFor={field}>
        Akyu runs on your Windows PC or Mac. Get the link by email and open it there.
      </label>
      <input
        ref={input}
        id={field}
        className="field"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="you@example.com"
        value={email}
        onFocus={warmPcLink}
        onChange={(e) => {
          setEmail(e.target.value)
          if (wrong) setStatus('idle')
        }}
        aria-invalid={status === 'invalid'}
        aria-describedby={`${field}-problem`}
      />
      <button className="btn" type="submit" disabled={status === 'sending'}>
        <span className="btn__face">{status === 'sending' ? 'Sending…' : 'Email me the link'}</span>
      </button>
      <div className="pclink__problem" id={`${field}-problem`} role="alert">
        {wrong && <p>{problem}</p>}
        {status === 'failed' && (
          <>
            <CopyLink url={PC_PAGE} onCopy={() => track('pc_link_copied', { placement })} />
            {/* Their own mail app: works even when every service of ours is down. */}
            <a className="pclink__quiet" href={mailSelf} onClick={() => track('pc_link_self', { placement, saved })}>
              Or email it to yourself
            </a>
          </>
        )}
      </div>
      <label className="pclink__news">
        <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} />
        <span>Also send me Akyu news now and then</span>
      </label>
      <div className="pclink__trap" aria-hidden="true">
        <label>
          Leave this empty
          <input type="text" name="company" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>
    </form>
  )
}
