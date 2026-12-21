import { useMemo, useState } from 'react'
import type { Screen } from './App'
import { useLook } from './appearance'
import { Appearance } from './LookPanel'
import { Card } from './Card'
import { learn, place } from './match'
import { DB_NAME } from './settings'
import { sortBy, SORTS, type Sort } from './sort'
import { LOCATION_LABEL, type Choice, type Doc, type Topic } from './types'

interface Props {
  docs: Doc[]
  topics: Topic[]
  vectors: Map<string, number[]>
  choices: Map<string, Choice>
  busy: boolean
  onScreen: (s: Screen) => void
  onSync: () => void
  onArchive: (d: Doc) => void
  onMove: (docId: string, from: string, to: string) => void
  onRemoveTopic: (t: Topic) => void
}

const PAGE = 50

export function Board({ docs, topics, vectors, choices, busy, onScreen, onSync, onArchive, onMove, onRemoveTopic }: Props) {
  const [where, setWhere] = useState('')
  const [days, setDays] = useState(0)
  const [limits, setLimits] = useState<Record<string, number>>({})
  const [now] = useState(Date.now)
  const [look, setLook] = useLook()
  const [sorts, setSorts] = useState<Record<string, Sort>>(() => JSON.parse(localStorage.getItem(`${DB_NAME}:sorts`) ?? '{}'))
  const sortColumn = (id: string, sort: Sort) => {
    const next = { ...sorts, [id]: sort }
    localStorage.setItem(`${DB_NAME}:sorts`, JSON.stringify(next))
    setSorts(next)
  }

  const shown = docs.filter(
    (d) => (!where || d.location === where) && (!days || now - Date.parse(d.saved_at) < days * 86_400_000),
  )
  const learned = useMemo(() => learn(docs, choices), [docs, choices])
  const placed = shown.map((doc) => ({ doc, ...place(doc, topics, vectors, choices.get(doc.id), learned) }))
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
          <button onClick={onSync} disabled={busy}>Sync now</button>
          <button className="primary" onClick={() => onScreen('topic')} disabled={busy}>+ New topic</button>
          <button onClick={() => onScreen('connect')}>Settings</button>
          <Appearance look={look} onChange={setLook} />
        </div>
      </header>
      <div className="board" data-size={look.size}>
        {columns.map((col) => {
          const sort = sorts[col.id] ?? 'saved'
          const cards = sortBy(placed.filter((p) => p.primary === col.id), (p) => p.doc, sort)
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
                const from = placed.find((p) => p.doc.id === id)?.primary
                if (id && from !== undefined) onMove(id, from, col.id)
              }}
            >
              <h2>
                {col.name}
                <span className="mute">{cards.length}</span>
                {col.topic && (
                  <button className="x" onClick={() => onRemoveTopic(col.topic)} aria-label={`Remove topic ${col.name}`}>×</button>
                )}
              </h2>
              <select value={sort} onChange={(e) => sortColumn(col.id, e.target.value as Sort)} aria-label={`Sort ${col.name}`}>
                {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              {cards.slice(0, limit).map(({ doc, also }) => (
                <Card
                  key={doc.id}
                  doc={doc}
                  size={look.size}
                  now={now}
                  column={col.id}
                  columns={columns}
                  also={also.map(nameOf).filter((n) => n !== undefined)}
                  onArchive={onArchive}
                  onMove={(to) => onMove(doc.id, col.id, to)}
                />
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
