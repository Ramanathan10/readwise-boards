import { useEffect, useMemo, useRef, useState } from 'react'
import { layout, nearest } from './model'
import { Empty, Item, type ViewProps } from './shared'

// Cost grows with the square of this, and a phone is several times slower.
const MOST = matchMedia('(max-width:760px)').matches ? 150 : 300
const W = 1000
const H = 700

/** Topics take the palette in their own order, so a filter never repaints them. */
const colour = (index: number) => (index >= 0 && index < 8 ? `var(--s${index + 1})` : 'var(--mute)')

export function Graph(view: ViewProps) {
  const { placed, topics } = view
  const [picked, setPicked] = useState('')
  const card = useRef<HTMLDivElement>(null)
  const items = placed.slice(0, MOST)
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest' })
  }, [picked])

  // Positions depend only on which documents there are and where each is filed.
  const key = JSON.stringify([items.map((p) => [p.doc.id, p.primary, !!p.doc.vector]), topics.map((t) => t.id)])
  const graph = useMemo(() => {
    const hubs = topics.filter((t) => items.some((p) => p.primary === t.id))
    const filed = items.flatMap((p, i): [number, number][] => {
      const hub = hubs.findIndex((t) => t.id === p.primary)
      return hub < 0 ? [] : [[i, items.length + hub]]
    })
    const links = [...nearest(items.map((p) => p.doc)), ...filed]
    const at = layout(items.length + hubs.length, links).map(([x, y]) => [40 + x * (W - 80), 40 + y * (H - 80)])
    return { hubs, links, at }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!items.some((p) => p.doc.vector)) return <Empty>The graph appears once the matching model has read your documents.</Empty>

  const chosen = items.findIndex((p) => p.doc.id === picked)
  const near = new Set(graph.links.flatMap(([a, b]) => (a === chosen ? [b] : b === chosen ? [a] : [])))

  return (
    <div className="view">
      <ul className="legend mute">
        {topics.map((t, i) => <li key={t.id}><i style={{ background: colour(i) }} />{t.name}</li>)}
        <li><i style={{ background: 'var(--mute)' }} />Unfiled</li>
      </ul>
      {placed.length > MOST && <p className="mute">Showing the first {MOST} of {placed.length}. Use the filter to see others.</p>}
      <div className="graph">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Documents linked to their topics and to the documents most like them">
          {graph.links.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={graph.at[a][0]} y1={graph.at[a][1]} x2={graph.at[b][0]} y2={graph.at[b][1]} data-on={a === chosen || b === chosen ? '' : undefined} />
          ))}
          {items.map((p, i) => (
            <g
              key={p.doc.id}
              className="node"
              role="button"
              tabIndex={0}
              aria-label={p.doc.title ?? 'Untitled'}
              aria-pressed={i === chosen}
              data-on={i === chosen || near.has(i) ? '' : undefined}
              onClick={() => setPicked(p.doc.id)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                setPicked(p.doc.id)
              }}
              transform={`translate(${graph.at[i]})`}
            >
              <title>{p.doc.title}</title>
              <circle className="hit" r="14" />
              <circle r={i === chosen ? 11 : 8} style={{ fill: colour(topics.findIndex((t) => t.id === p.primary)) }} />
            </g>
          ))}
          {graph.hubs.map((t, i) => (
            <g key={t.id} transform={`translate(${graph.at[items.length + i]})`} className="hub">
              <circle r="14" style={{ stroke: colour(topics.indexOf(t)) }} />
              <text y="-22">{t.name}</text>
            </g>
          ))}
        </svg>
      </div>
      {chosen >= 0 ? (
        <div className="board stack" data-size="balanced" ref={card}><Item p={items[chosen]} size="balanced" {...view} /></div>
      ) : (
        <p className="mute">Select a dot to see the document. Lines join similar documents, and each document to its topic.</p>
      )}
    </div>
  )
}
