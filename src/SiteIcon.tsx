import { useState } from 'react'
import { domain } from './appearance'

/** The site's favicon. Only the domain leaves the browser: a full address can carry a subscriber's token. */
export function SiteIcon({ source, fallback = '' }: { source: string | null | undefined; fallback?: string }) {
  const host = domain(source)
  const [failed, setFailed] = useState('')
  if (!host || failed === host) return fallback
  return (
    <img
      className="favicon"
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`}
      alt=""
      title={host}
      width="16"
      height="16"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(host)}
      // For a site it does not know, the service sends a 16px globe that still loads as an image.
      onLoad={(e) => e.currentTarget.naturalWidth <= 16 && setFailed(host)}
    />
  )
}
