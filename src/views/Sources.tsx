import { useState } from 'react'
import { SiteIcon } from '../SiteIcon'
import { sources } from './model'
import { Empty, Item, type ViewProps } from './shared'

const PAGE = 30

export function Sources({ archiveSynced, ...view }: ViewProps & { archiveSynced: boolean }) {
  const [open, setOpen] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const all = sources(view.placed, view.now)
  if (!all.length) return <Empty>Nothing matches the filter.</Empty>

  return (
    <div className="view grid">
      {all.map((s) => (
        <section className="source-card" key={s.name} data-open={open === s.name ? '' : undefined}>
          <div className="line">
            <span className="tile" aria-hidden="true"><SiteIcon source={s.items[0].doc.source_url} fallback={s.name.charAt(0).toUpperCase()} /></span>
            <div>
              <h2>{s.name}</h2>
              <div className="mute">{s.items.length} saved</div>
            </div>
          </div>
          <div className="meter" aria-hidden="true"><i style={{ width: `${(s.items.length / all[0].items.length) * 100}%` }} /></div>
          <p className="mute">
            {[s.stale && `${s.stale} unread for over a month`, archiveSynced && `${s.archived} archived`].filter(Boolean).join(' · ') || 'Nothing older than a month'}
          </p>
          <button type="button" className="toggle" aria-expanded={open === s.name} onClick={() => { setOpen(open === s.name ? '' : s.name); setLimit(PAGE) }}>
            {open === s.name ? 'Hide' : 'Show all'}
          </button>
          {open === s.name && (
            <div className="board stack" data-size={view.size}>
              {s.items.slice(0, limit).map((p) => <Item key={p.doc.id} p={p} {...view} />)}
              {s.items.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)}>Show more</button>}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
