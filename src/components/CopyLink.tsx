import { useState } from 'react'
import './PcLinkForm.css'

/** Copies an address. Some in-app browsers block copying: then it shows the address instead. */
export function CopyLink({ url, onCopy }: { url: string; onCopy?: () => void }) {
  const [state, setState] = useState<'idle' | 'copied' | 'blocked'>('idle')

  async function copy() {
    onCopy?.()
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('blocked')
    }
  }

  return (
    <span className="copylink" aria-live="polite">
      {state === 'blocked' ? (
        <>Copy this address: <strong>{url.replace(/^https:\/\/|\/$/g, '')}</strong></>
      ) : (
        <button type="button" className="pclink__quiet" onClick={() => void copy()}>
          {state === 'copied' ? 'Link copied' : 'Copy the link'}
        </button>
      )}
    </span>
  )
}
