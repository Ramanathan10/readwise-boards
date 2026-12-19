import { useState } from 'react'
import type { Screen } from './App'
import { place } from './match'
import { LOCATION_LABEL, type Choice, type Doc, type Topic } from './types'

interface Props {
  docs: Doc[]
  topics: Topic[]
  vectors: Map<string, number[]>
  choices: Map<string, Choice>
  busy: boolean
  onScreen: (s: Screen) => void
  onSync: (full: boolean) => void
  onArchive: (d: Doc) => void
  onMove: (docId: string, topicId: string) => void
  onRemoveTopic: (t: Topic) => void
}

const PAGE = 50

export function Board({ docs, topics, vectors, choices, busy, onScreen, onSync, onArchive, onMove, onRemoveTopic }: Props) {
  const [where, setWhere] = useState('')
  const [days, setDays] = useState(0)
  const [limits, setLimits] = useState<Record<string, number>>({})
  const [now] = useState(Date.now)

  const shown = docs.filter(
    (d) => (!where || d.location === where) && (!days || now - Date.parse(d.saved_at) < days * 86_400_000),
  )
  const placed = shown.map((doc) => ({ doc, ...place(doc, topics, vectors, choices.get(doc.id)) }))
  const nameOf = (id: string) => topics.find((t) => t.id === id)?.name
  const columns = [...topics.map((t) => ({ id: t.id, name: t.name, topic: t })), { id: '', name: 'Unfiled', topic: null }]

  return (
    <>
      <header>
        <div>
          <h1>Readwise Boards</h1>
          <div className="mute">{shown.length} documents</div>
        </div>
        <div className="tools">
          <select value={where} onChange={(e) => setWhere(e.target.value)} aria-label="Location">
            <option value="">All locations</option>
            {Object.entries(LOCATION_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Saved">
            <option value={0}>Any time</option>
            <option value={7}>Past week</option>
            <option value={30}>Past month</option>
          </select>
          <button onClick={() => onSync(false)} disabled={busy}>Sync now</button>
          <button onClick={() => onSync(true)} disabled={busy} title="Also removes documents deleted in Reader">Full resync</button>
          <button className="primary" onClick={() => onScreen('topic')} disabled={busy}>+ New topic</button>
          <button onClick={() => onScreen('connect')}>Settings</button>
        </div>
      </header>
      <div className="board">
        {columns.map((col) => {
          const cards = placed.filter((p) => p.primary === col.id)
          const limit = limits[col.id] ?? PAGE
          return (
            <section
              className="col"
              key={col.id}
              aria-label={col.name}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const id = e.dataTransfer.getData('application/x-doc')
                if (id) onMove(id, col.id)
              }}
            >
              <h2>
                {col.name}
                <span className="mute">{cards.length}</span>
                {col.topic && (
                  <button className="x" onClick={() => onRemoveTopic(col.topic)} aria-label={`Remove topic ${col.name}`}>×</button>
                )}
              </h2>
              {cards.slice(0, limit).map(({ doc, also }) => (
                <article key={doc.id} draggable onDragStart={(e) => e.dataTransfer.setData('application/x-doc', doc.id)}>
                  <div className="mute">
                    {[doc.site_name, LOCATION_LABEL[doc.location as keyof typeof LOCATION_LABEL], doc.reading_time].filter(Boolean).join(' · ')}
                  </div>
                  <h3>{doc.title ?? 'Untitled'}</h3>
                  <p>{doc.summary}</p>
                  {also.map((id) => <span className="chip" key={id}>{nameOf(id)}</span>)}
                  <div className="acts">
                    {doc.url.startsWith('https://') && <a href={doc.url} target="_blank" rel="noreferrer">Open</a>}
                    {doc.location !== 'archive' && <button onClick={() => onArchive(doc)}>Archive</button>}
                    <select value={col.id} onChange={(e) => onMove(doc.id, e.target.value)} aria-label={`Move ${doc.title}`}>
                      {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </article>
              ))}
              {cards.length > limit && (
                <button onClick={() => setLimits({ ...limits, [col.id]: limit + PAGE })}>Show more</button>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}
