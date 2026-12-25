import { useState } from 'react'
import { ago, extraText, shortSite, type Look } from './appearance'
import { SiteIcon } from './SiteIcon'
import { safeLink } from './views/model'
import { LOCATION_LABEL, type Doc } from './types'

interface Props {
  doc: Doc
  size: Look['size']
  now: number
  column: string
  columns: { id: string; name: string }[]
  also: string[]
  onArchive: (d: Doc) => void
  onMove: (to: string) => void
}

export function Card({ doc, size, now, column, columns, also, onArchive, onMove }: Props) {
  const [open, setOpen] = useState(false)
  const link = safeLink(doc)
  const title = doc.title ?? 'Untitled'
  const where = LOCATION_LABEL[doc.location as keyof typeof LOCATION_LABEL]
  const tags = Object.values(doc.tags ?? {}).map((t) => t.name)
  const site = shortSite(doc.site_name)
  const extra = extraText(doc.title, doc.summary)
  // Expanded keeps a summary that goes well past the title; the other sizes drop any repeat.
  const summary = extra === null || (size === 'expanded' && extra > 40) ? doc.summary : ''

  const heading = <h3>{link ? <a href={link} target="_blank" rel="noreferrer">{title}</a> : title}</h3>
  const archivable = doc.location !== 'archive'
  const move = (className: string) => (
    <select className={className} value={column} onChange={(e) => onMove(e.target.value)} aria-label={`Move ${title}`}>
      {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  )
  const chips = also.map((name) => <span className="chip" key={name}>{name}</span>)

  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData('application/x-doc', doc.id)}
      onClick={(e) => {
        // The title link and the controls handle themselves, and selecting text is not a click.
        if ((e.target as Element).closest('a, button, select') || getSelection()?.toString()) return
        if (link) window.open(link, '_blank', 'noopener,noreferrer')
      }}
    >
      {size === 'compressed' && (
        <>
          <div className="line">
            <span className="tile" aria-hidden="true"><SiteIcon source={doc.source_url} fallback={site.charAt(0).toUpperCase() || '?'} /></span>
            <div>
              {heading}
              <div className="mute">{[site, doc.reading_time].filter(Boolean).join(' · ')}</div>
            </div>
            <button type="button" className="more" aria-label={`Actions for ${title}`} aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button>
          </div>
          {open && (
            <div className="acts">
              {archivable && <button className="fill" onClick={() => onArchive(doc)}>Archive</button>}
              {move('fill')}
            </div>
          )}
        </>
      )}
      {size === 'balanced' && (
        <>
          <div className="mute"><SiteIcon source={doc.source_url} />{[doc.site_name, where, doc.reading_time].filter(Boolean).join(' · ')}</div>
          {heading}
          {summary && <p>{summary}</p>}
          {chips}
          <div className="foot">
            {archivable && (
              <button className="icon" aria-label={`Archive ${title}`} title="Archive" onClick={() => onArchive(doc)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11h14V8M10 12h4" /></svg>
              </button>
            )}
            {move('quiet')}
          </div>
        </>
      )}
      {size === 'expanded' && (
        <>
          {heading}
          <div className="mute"><SiteIcon source={doc.source_url} />{[doc.site_name, where].filter(Boolean).join(' · ')}</div>
          <dl>
            {[
              ['Read', doc.reading_time],
              ['Words', doc.word_count?.toLocaleString('en')],
              ['Saved', ago(doc.saved_at, now)],
            ].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {summary && <p>{summary}</p>}
          {chips}
          {tags.map((t) => <span className="tag" key={t}>#{t}</span>)}
          <div className="foot">
            {link && <a className="open" href={link} target="_blank" rel="noreferrer">Open</a>}
            {archivable && <button className="quiet" onClick={() => onArchive(doc)}>Archive</button>}
            {move('quiet')}
          </div>
        </>
      )}
    </article>
  )
}
