import { useState } from 'react'
import { age, AGES } from './model'
import { Empty, Item, type ViewProps } from './shared'

const PAGE = 30

export function Timeline(view: ViewProps) {
  const [limits, setLimits] = useState<Record<string, number>>({})
  if (!view.placed.length) return <Empty>Nothing matches the filter.</Empty>
  const newest = [...view.placed].sort((a, b) => b.doc.saved_at.localeCompare(a.doc.saved_at))

  return (
    <div className="view narrow">
      {AGES.map((name) => {
        const items = newest.filter((p) => age(p.doc.saved_at, view.now) === name)
        const limit = limits[name] ?? PAGE
        return items.length > 0 && (
          <section key={name} aria-label={name}>
            <h2 className="cap">{name} · {items.length}</h2>
            <div className="board stack" data-size="compressed">{items.slice(0, limit).map((p) => <Item key={p.doc.id} p={p} {...view} />)}</div>
            {items.length > limit && <button type="button" onClick={() => setLimits({ ...limits, [name]: limit + PAGE })}>Show more</button>}
          </section>
        )
      })}
    </div>
  )
}
