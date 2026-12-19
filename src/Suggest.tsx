import { useState } from 'react'
import { suggestTopics } from './llm'
import { suggestFromTags } from './match'
import type { Doc } from './types'

interface Props {
  docs: Doc[]
  llmKey: string
  onError: (e: unknown) => void
  onDone: (topics: { name: string; description: string }[]) => void
}

export function Suggest({ docs, llmKey, onError, onDone }: Props) {
  const [rows, setRows] = useState(() =>
    suggestFromTags(docs).map((s) => ({ name: s.name, description: '', note: `${s.count} tagged`, keep: true })),
  )
  const [asking, setAsking] = useState(false)
  const set = (i: number, change: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...change } : r)))

  async function askClaude() {
    setAsking(true)
    try {
      const found = await suggestTopics(llmKey, docs)
      const have = new Set(rows.map((r) => r.name.toLowerCase()))
      setRows([
        ...rows,
        ...found.filter((t) => !have.has(t.name.toLowerCase())).map((t) => ({ ...t, note: 'from Claude', keep: true })),
      ])
    } catch (e) {
      onError(e)
    }
    setAsking(false)
  }

  return (
    <div className="panel">
      <h1>Choose your topics</h1>
      <p className="mute">Synced {docs.length} documents. Untick or rename before creating the board.</p>
      {!rows.length && <p>No tags to suggest from. You can add topics from the board.</p>}
      {rows.map((r, i) => (
        <div className="row" key={i}>
          <input type="checkbox" checked={r.keep} onChange={(e) => set(i, { keep: e.target.checked })} aria-label={`Keep ${r.name}`} />
          <input type="text" value={r.name} onChange={(e) => set(i, { name: e.target.value })} aria-label="Topic name" />
          <span className="mute">{r.note}</span>
        </div>
      ))}
      <div className="tools">
        <button
          className="primary"
          onClick={() => onDone(rows.filter((r) => r.keep && r.name.trim()).map((r) => ({ name: r.name.trim(), description: r.description })))}
        >
          Create board
        </button>
        {llmKey && <button onClick={askClaude} disabled={asking}>{asking ? 'Asking Claude…' : 'Suggest more with Claude'}</button>}
      </div>
    </div>
  )
}
