import { useEffect, useState } from 'react'
import type { Member } from './auth'
import { dismiss, inbox, markRead, safeLink, type InboxNotice } from './notices'

const KIND: Record<InboxNotice['kind'], string> = {
  info: 'A note from Akyu', success: 'Good news', warning: 'Heads up', billing: 'About your billing', update: 'New in Akyu',
}

/** Messages for this person, above their plan. Shows nothing at all when there are none or the
 * inbox cannot be reached: the account page must never break because of it. */
export function Inbox({ member }: { member: Member }) {
  const [notices, setNotices] = useState<InboxNotice[]>([])
  const [fresh, setFresh] = useState<Set<string>>(new Set())

  useEffect(() => {
    let live = true
    let timer: number | undefined
    inbox(member).then(found => {
      if (!live) return
      setNotices(found)
      const unread = found.filter(n => !n.read_at).map(n => n.id)
      setFresh(new Set(unread))
      // Counted as read once it has been on screen for a moment; the "New" mark stays for this visit.
      if (unread.length) timer = window.setTimeout(() => { markRead(member, unread).catch(() => {}) }, 2000)
    }).catch(() => { if (live) setNotices([]) })
    return () => { live = false; clearTimeout(timer) }
  }, [member])

  if (notices.length === 0) return null
  return <section className="inbox" aria-label="Messages from Akyu">
    {notices.map(notice => {
      const link = safeLink(notice.link)
      return <article key={notice.id} className={`inbox-note ${notice.kind}`}>
        <div className="inbox-top">
          <span className="inbox-kind">{KIND[notice.kind] ?? KIND.info}{fresh.has(notice.id) && <b className="inbox-new">New</b>}</span>
          <button className="inbox-close" aria-label={`Dismiss “${notice.title}”`} onClick={() => {
            setNotices(list => list.filter(n => n.id !== notice.id))
            dismiss(member, notice.id).catch(() => {})
          }}>×</button>
        </div>
        <h2>{notice.title}</h2>
        <p>{notice.body}</p>
        <div className="inbox-foot">
          {link && <a className="launch-link" href={link} target="_blank" rel="noopener noreferrer">Open link <span aria-hidden="true">↗</span></a>}
          <time dateTime={notice.show_at}>{new Date(notice.show_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
        </div>
      </article>
    })}
  </section>
}
