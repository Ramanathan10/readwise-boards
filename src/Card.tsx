import { useState } from 'react'
import { ago, type Look } from './appearance'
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
  const link = doc.url.startsWith('https://') ? doc.url : ''
  const title = doc.title ?? 'Untitled'
  const where = LOCATION_LABEL[doc.location as keyof typeof LOCATION_LABEL]
  const published = doc.published_date ? new Date(doc.published_date) : null
  const meta = {
    compressed: [doc.site_name, doc.reading_time],
    balanced: [doc.site_name, where, doc.reading_time],
    expanded: [doc.site_name, where, doc.reading_time, doc.word_count && `${doc.word_count.toLocaleString('en')} words`],
  }[size]
  const tags = Object.values(doc.tags ?? {}).map((t) => t.name)

  const heading = <h3>{link ? <a href={link} target="_blank" rel="noreferrer">{title}</a> : title}</h3>
  const actions = (
    <div className="acts">
      {size === 'expanded' && link && <a className="open" href={link} target="_blank" rel="noreferrer">Open in Reader</a>}
      {doc.location !== 'archive' && <button onClick={() => onArchive(doc)}>Archive</button>}
      <select value={column} onChange={(e) => onMove(e.target.value)} aria-label={`Move ${title}`}>
        {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </div>
  )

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
      {size === 'compressed' ? (
        <>
          <div className="line">
            <div>
              {heading}
              <div className="mute">{meta.filter(Boolean).join(' · ')}</div>
            </div>
            <button type="button" className="more" aria-label={`Actions for ${title}`} aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button>
          </div>
          {open && actions}
        </>
      ) : (
        <>
          <div className="mute">{meta.filter(Boolean).join(' · ')}</div>
          {heading}
          <p>{doc.summary}</p>
          {also.map((name) => <span className="chip" key={name}>{name}</span>)}
          {size === 'expanded' && (
            <>
              {tags.map((t) => <span className="tag" key={t}>#{t}</span>)}
              <div className="mute when">
                {[`Saved ${ago(doc.saved_at, now)}`, published && !Number.isNaN(+published) && `Published ${published.toISOString().slice(0, 10)}`].filter(Boolean).join(' · ')}
              </div>
            </>
          )}
          {actions}
        </>
      )}
    </article>
  )
}
