import { useState } from 'react'
import { minutes, pickQueue } from './model'
import { Empty, Item, type ViewProps } from './shared'

const BUDGETS = [[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour']] as const

export function Queue(view: ViewProps) {
  const [budget, setBudget] = useState(15)
  const picked = pickQueue(view.placed, budget)
  const total = picked.reduce((sum, p) => sum + minutes(p.doc)!, 0)

  return (
    <div className="view narrow">
      <div role="group" aria-label="Time you have">
        <div className="cap">I have</div>
        <div className="chips">
          {BUDGETS.map(([value, label]) => <button type="button" key={value} aria-pressed={budget === value} onClick={() => setBudget(value)}>{label}</button>)}
        </div>
      </div>
      {picked.length ? (
        <>
          <p className="mute">{picked.length} {picked.length === 1 ? 'read' : 'reads'}, {total} minutes. Newest first, one per topic.</p>
          <div className="board stack" data-size="compressed">{picked.map((p) => <Item key={p.doc.id} p={p} {...view} />)}</div>
        </>
      ) : (
        <Empty>Nothing that short. Try more time.</Empty>
      )}
    </div>
  )
}
