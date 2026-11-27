import type { ReactNode } from 'react'
import { copy } from '../lib/copy'
import { isLaunch } from './DemoTag'
import './Faq.css'

export function Faq() {
  const c = copy()

  const items: ReadonlyArray<{ q: string; a: ReactNode }> = [
    {
      q: 'How much is Akyu?',
      a: <p>Akyu Pro is $9 per month or $69 per year. Both plans include the same Windows app. <a href="../pricing/">See plans.</a></p>,
    },
    {
      q: 'How do I get Akyu on my PC?',
      a: <p>Sign in with Google, choose a plan and get the Windows installer from your account. Use the same Google account in the app.</p>,
    },
    {
      q: 'How do I cancel?',
      a: <p>Open your account and choose Manage billing. Your account shows when your current access ends.</p>,
    },
    {
      q: 'What data does Akyu use?',
      a: <p>Your settings control activity tracking, sync and cloud assistance. The <a href="../privacy/">privacy page</a> explains what each feature sends.</p>,
    },
    {
      q: 'Will Akyu send emails for me?',
      a: (
        <p>
          No. Akyu never sends or submits anything without your OK. When you ask, it writes a draft, and if you press
          Insert it types the draft into the reply box. Pressing Send is always your click.
          {!isLaunch('emailReply') && ' Drafting email replies is planned for after launch, not for day one.'}
        </p>
      ),
    },
    {
      q: c.faq.otherQuestion,
      a: <p>{c.faq.otherAnswer}</p>,
    },
  ]

  return (
    <section className="section faq" id="faq" data-recap="the questions">
      <div className="wrap">
        <h2>Fair questions</h2>
        <div className="faq__list">
          {items.map((item) => (
            <details className="faq__item" key={item.q}>
              <summary>{item.q}</summary>
              <div className="faq__answer">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
