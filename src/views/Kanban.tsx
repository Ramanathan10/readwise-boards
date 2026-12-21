import { useState } from 'react'
import type { Look } from '../appearance'
import { DB_NAME } from '../settings'
import { sortBy, SORTS, type Sort } from '../sort'
import type { Topic } from '../types'
import { Item, type ViewProps } from './shared'

const PAGE = 50

export function Kanban({ size, onRemoveTopic, ...view }: ViewProps & { size: Look['size']; onRemoveTopic: (t: Topic) => void }) {
  const { placed, topics, onMove } = view
  const [limits, setLimits] = useState<Record<string, number>>({})
  const [sorts, setSorts] = useState<Record<string, Sort>>(() => JSON.parse(localStorage.getItem(`${DB_NAME}:sorts`) ?? '{}'))
  const sortColumn = (id: string, sort: Sort) => {
    const next = { ...sorts, [id]: sort }
    localStorage.setItem(`${DB_NAME}:sorts`, JSON.stringify(next))
    setSorts(next)
  }
  const columns = [...topics.map((t) => ({ id: t.id, name: t.name, topic: t })), { id: '', name: 'Unfiled', topic: null }]

  return (
    <div className="board" data-size={size}>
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
            {cards.slice(0, limit).map((p) => <Item key={p.doc.id} p={p} size={size} {...view} />)}
            {cards.length > limit && (
              <button onClick={() => setLimits({ ...limits, [col.id]: limit + PAGE })}>Show more</button>
            )}
          </section>
        )
      })}
    </div>
  )
}
