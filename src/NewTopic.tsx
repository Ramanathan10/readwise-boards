import { useState } from 'react'
import { embed } from './embed'
import { confirmMatches } from './llm'
import { BORDERLINE, MATCH, learn, place, score, topicLabel, topicText } from './match'
import type { Choice, Doc, Topic } from './types'

interface Props {
  docs: Doc[]
  topics: Topic[]
  vectors: Map<string, number[]>
  choices: Map<string, Choice>
  llmKey: string
  onError: (e: unknown) => void
  onCancel: () => void
  onCreate: (topic: { name: string; description: string }, picked: string[], rejected: string[]) => void
}

interface Match {
  doc: Doc
  strong: boolean
}

export function NewTopic({ docs, topics, vectors, choices, llmKey, onError, onCancel, onCreate }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [matches, setMatches] = useState<Match[] | null>(null)
  const [picked, setPicked] = useState(new Set<string>())
  const [working, setWorking] = useState('')
  const taken = topics.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())
  const learned = learn(docs, choices)
  const columnName = (d: Doc) => {
    const id = place(d, topics, vectors, choices.get(d.id), learned).primary
    return topics.find((t) => t.id === id)?.name ?? 'Unfiled'
  }

  async function find() {
    setWorking('Searching your library…')
    try {
      const topic = { id: 'preview', name: name.trim(), description: description.trim(), order: 0 }
      const [vector] = await embed([topicText(topic)])
      const ranked = docs
        .map((doc) => ({ doc, s: score(doc, topic, vector) }))
        .filter((r) => r.s >= BORDERLINE)
        .sort((a, b) => b.s - a.s)
        .map((r) => ({ doc: r.doc, strong: r.s >= MATCH }))
      const shown = [...ranked.filter((r) => r.strong), ...ranked.filter((r) => !r.strong).slice(0, 30)]
      setMatches(shown)
      setPicked(new Set(shown.filter((r) => r.strong).map((r) => r.doc.id)))
    } catch (e) {
      onError(e)
    }
    setWorking('')
  }

  async function check() {
    setWorking('Asking Claude…')
    try {
      const sent = matches!.slice(0, 100).map((m) => m.doc)
      const yes = await confirmMatches(llmKey, topicLabel({ name, description }), sent)
      // Keep the ticks on anything Claude was not shown.
      const unseen = [...picked].filter((id) => !sent.some((d) => d.id === id))
      setPicked(new Set([...yes, ...unseen]))
    } catch (e) {
      onError(e)
    }
    setWorking('')
  }

  const toggle = (id: string) => {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
  }

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        void find()
      }}
    >
      <h1>New topic</h1>
      <label className="field">
        Name
        <input type="text" value={name} onChange={(e) => (setName(e.target.value), setMatches(null))} required autoFocus />
      </label>
      <label className="field">
        What belongs here? (one sentence, optional)
        <textarea rows={2} value={description} onChange={(e) => (setDescription(e.target.value), setMatches(null))} />
      </label>
      {taken && <p role="alert">You already have a topic with this name.</p>}
      {matches && (
        <div>
          <strong>{matches.length ? 'Matches in your library' : 'Nothing matches yet. You can still create the column.'}</strong>
          <p className="mute">A ticked document moves to the new column.</p>
          {matches.map(({ doc, strong }) => (
            <label className="row" key={doc.id}>
              <input type="checkbox" checked={picked.has(doc.id)} onChange={() => toggle(doc.id)} />
              <span className="grow">
                {doc.title ?? 'Untitled'}
                <br />
                <span className="mute">now in {columnName(doc)}</span>
              </span>
              <span className="chip">{strong ? 'Strong' : 'Borderline'}</span>
            </label>
          ))}
        </div>
      )}
      {working && <p role="status">{working}</p>}
      <div className="tools">
        {matches ? (
          <button
            type="button"
            className="primary"
            disabled={taken || !!working}
            onClick={() =>
              onCreate(
                { name: name.trim(), description: description.trim() },
                [...picked],
                matches.filter((m) => m.strong && !picked.has(m.doc.id)).map((m) => m.doc.id),
              )
            }
          >
            Create column
          </button>
        ) : (
          <button className="primary" disabled={taken || !name.trim() || !!working}>Find matches</button>
        )}
        {llmKey && !!matches?.length && (
          <button type="button" onClick={check} disabled={!!working}>Check matches with Claude</button>
        )}
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
