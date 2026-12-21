import { useState } from 'react'
import { safeLink } from './model'
import { Item, type ViewProps } from './shared'

export function Triage(view: ViewProps) {
  const [skipped, setSkipped] = useState(new Set<string>())
  // Archiving drops a document from this list, so the next one is always at the front.
  const pool = view.placed.filter((p) => p.doc.location !== 'archive' && !skipped.has(p.doc.id))
  const p = pool[0]

  if (!p) {
    return (
      <div className="view narrow center">
        <p className="mute">Nothing left to triage.</p>
        {skipped.size > 0 && <button type="button" onClick={() => setSkipped(new Set())}>See the {skipped.size} you skipped</button>}
      </div>
    )
  }
  const link = safeLink(p.doc)
  return (
    <div className="view narrow center">
      <p className="mute">{pool.length} left</p>
      <div className="board stack triage" data-size="expanded"><Item key={p.doc.id} p={p} {...view} size="expanded" /></div>
      <div className="three">
        <button type="button" onClick={() => view.onArchive(p.doc)}>Archive</button>
        <button type="button" onClick={() => setSkipped(new Set([...skipped, p.doc.id]))}>Skip</button>
        {link && <a className="read" href={link} target="_blank" rel="noreferrer">Read</a>}
      </div>
    </div>
  )
}
