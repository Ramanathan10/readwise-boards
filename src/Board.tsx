import { useMemo, useState } from 'react'
import type { Screen } from './App'
import { useLook } from './appearance'
import { learn, place } from './match'
import { DB_NAME, type Settings } from './settings'
import { TopBar } from './TopBar'
import type { Choice, Doc, Topic } from './types'
import { Graph } from './views/Graph'
import { Kanban } from './views/Kanban'
import { ListView } from './views/ListView'
import { parseView, type View } from './views/model'
import { Queue } from './views/Queue'
import { Sources } from './views/Sources'
import { Timeline } from './views/Timeline'
import { Triage } from './views/Triage'

interface Props {
  docs: Doc[]
  topics: Topic[]
  vectors: Map<string, number[]>
  choices: Map<string, Choice>
  busy: boolean
  settings: Settings | null
  onConnect: (s: Settings) => void
  onDisconnect: () => void
  onScreen: (s: Screen) => void
  onSync: () => void
  onArchive: (d: Doc) => void
  onMove: (docId: string, from: string, to: string) => void
  onRemoveTopic: (t: Topic) => void
}

export function Board({ docs, topics, vectors, choices, busy, settings, onConnect, onDisconnect, onScreen, onSync, onArchive, onMove, onRemoveTopic }: Props) {
  const [where, setWhere] = useState('')
  const [days, setDays] = useState(0)
  const [now] = useState(Date.now)
  const [look, setLook] = useLook()
  const [view, setView] = useState(() => parseView(localStorage.getItem(`${DB_NAME}:view`)))
  const changeView = (next: View) => {
    localStorage.setItem(`${DB_NAME}:view`, next)
    setView(next)
  }

  const shown = docs.filter(
    (d) => (!where || d.location === where) && (!days || now - Date.parse(d.saved_at) < days * 86_400_000),
  )
  const learned = useMemo(() => learn(docs, choices), [docs, choices])
  const placed = shown.map((doc) => ({ doc, ...place(doc, topics, vectors, choices.get(doc.id), learned) }))
  const columns = [...topics.map((t) => ({ id: t.id, name: t.name })), { id: '', name: 'Unfiled' }]
  const shared = { placed, topics, columns, now, onArchive, onMove }

  return (
    <>
      <TopBar
        view={view}
        onView={changeView}
        count={shown.length}
        where={where}
        onWhere={setWhere}
        days={days}
        onDays={setDays}
        look={look}
        onLook={setLook}
        settings={settings}
        busy={busy}
        onSync={onSync}
        onTopic={() => onScreen('topic')}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />
      <main>
        {view === 'board' && <Kanban {...shared} size={look.size} onRemoveTopic={onRemoveTopic} />}
        {view === 'list' && <ListView {...shared} />}
        {view === 'queue' && <Queue {...shared} />}
        {view === 'triage' && <Triage {...shared} />}
        {view === 'timeline' && <Timeline {...shared} />}
        {view === 'sources' && <Sources {...shared} archiveSynced={!!settings?.locations.includes('archive')} />}
        {view === 'map' && <Graph {...shared} />}
      </main>
    </>
  )
}
