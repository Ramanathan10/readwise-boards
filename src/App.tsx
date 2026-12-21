import { Analytics } from '@vercel/analytics/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Board } from './Board'
import { Connect } from './Connect'
import { openDb } from './db'
import { demoReader } from './demo'
import { embed } from './embed'
import { suggestFromTags, topicText } from './match'
import { NewTopic } from './NewTopic'
import { readwise, type Reader } from './readwise'
import { clearSettings, DB_NAME, DEMO, loadSettings, saveSettings, type Settings } from './settings'
import { Suggest } from './Suggest'
import { topicVectors, embedDocs, sync } from './sync'
import type { Choice, Doc, Topic } from './types'

const db = openDb(DB_NAME)
const demo = DEMO ? demoReader() : null
const readerFor = (token: string): Reader => demo ?? readwise(token)
let upgrade: Promise<void> | undefined
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

/** The demo has no token to ask for, so a first visit starts on a filled board. */
const firstDemoVisit: Settings | null =
  DEMO && !loadSettings() ? { token: '', llmKey: '', locations: ['new', 'later', 'shortlist', 'archive'] } : null

async function seedDemo(settings: Settings) {
  const docs = await demo!.list({})
  await db.docs.bulkPut(docs)
  // Tags file these at once. The model sorts the rest when it has loaded.
  if (!(await db.topics.count())) {
    await db.topics.bulkAdd(suggestFromTags(docs).map((s, i) => ({ id: newId(), name: s.name, description: '', order: i })))
  }
  saveSettings(settings)
}

export type Screen = 'connect' | 'suggest' | 'board' | 'topic'

export default function App() {
  const [settings, setSettings] = useState(() => firstDemoVisit ?? loadSettings())
  const [screen, setScreen] = useState<Screen>(settings ? 'board' : 'connect')
  const [docs, setDocs] = useState<Doc[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [choices, setChoices] = useState(new Map<string, Choice>())
  const [vectors, setVectors] = useState(new Map<string, number[]>())
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    const [d, t, c] = await Promise.all([db.docs.toArray(), db.topics.orderBy(':id').toArray(), db.choices.toArray()])
    setDocs(d.sort((a, b) => b.saved_at.localeCompare(a.saved_at)))
    setTopics(t.sort((a, b) => a.order - b.order))
    setChoices(new Map(c.map((x) => [x.docId, x])))
    setLoaded(true)
  }, [])

  // Stored vectors go stale when the matching model changes. Redo them on this device without asking Readwise.
  useEffect(() => {
    // Ask the browser not to evict the library when disk space runs low.
    void navigator.storage?.persist?.()
    upgrade ??= (async () => {
      if (firstDemoVisit) await seedDemo(firstDemoVisit)
      await reload()
      await embedDocs(db, embed, setBusy)
    })()
    upgrade
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => {
        setBusy('')
        void reload()
      })
    if (!firstDemoVisit) void reload()
  }, [reload])

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e))

  useEffect(() => {
    if (!topics.length) return
    let stale = false
    topicVectors(db, embed, topics.map(topicText))
      .then((v) => !stale && setVectors(new Map(topics.map((t, i) => [t.id, v[i]]))))
      .catch(fail)
    return () => void (stale = true)
  }, [topics])

  async function runSync(s: Settings) {
    setError('')
    setBusy('Starting…')
    try {
      await sync(db, readerFor(s.token), embed, s.locations, setBusy)
      return true
    } catch (e) {
      fail(e)
      return false
    } finally {
      await reload()
      setBusy('')
    }
  }

  async function connect(s: Settings) {
    setError('')
    setBusy('Checking the token…')
    try {
      if (!(await readerFor(s.token).check())) throw new Error('Readwise rejected the token.')
    } catch (e) {
      setBusy('')
      return fail(e)
    }
    saveSettings(s)
    setSettings(s)
    if (await runSync(s)) setScreen((await db.topics.count()) ? 'board' : 'suggest')
  }

  async function addTopics(list: { name: string; description: string }[]) {
    const start = Date.now()
    const added = list.map((t, i) => ({ ...t, id: newId(), order: start + i }))
    await db.topics.bulkAdd(added)
    await reload()
    return added
  }

  async function choose(docId: string, change: (c: Choice) => Choice) {
    await db.choices.put(change(choices.get(docId) ?? { docId, not: [] }))
    await reload()
  }

  async function archive(doc: Doc) {
    setError('')
    const moved = { ...doc, location: 'archive' }
    const put = (d: Doc) => setDocs((all) => all.map((x) => (x.id === d.id ? d : x)))
    put(moved)
    try {
      await readerFor(settings!.token).archive(doc.id)
      if (settings!.locations.includes('archive')) await db.docs.put(moved)
      else await db.docs.delete(doc.id)
      await reload()
    } catch (e) {
      put(doc)
      fail(e)
    }
  }

  async function removeTopic(topic: Topic) {
    if (!confirm(`Remove the topic "${topic.name}"? Its documents stay in your library.`)) return
    await db.topics.delete(topic.id)
    await reload()
  }

  async function disconnect() {
    if (!confirm('Delete the token, documents and topics stored in this browser? Readwise is not touched.')) return
    await db.delete()
    clearSettings()
    location.reload()
  }

  // Columns are meaningless until every topic has a vector. The demo's are filed by tag, so it need not wait.
  const ready = useMemo(() => loaded && (DEMO || topics.every((t) => vectors.has(t.id))), [loaded, topics, vectors])

  return (
    <>
      <Analytics />
      {DEMO && <div className="banner">Demo with made-up articles. Nothing is sent to Readwise.</div>}
      {error && (
        <div className="banner error" role="alert">
          {error} <button onClick={() => setError('')}>Dismiss</button>
        </div>
      )}
      {busy && <div className="banner" role="status">{busy}</div>}

      {screen === 'connect' && (
        <Connect
          settings={settings}
          busy={!!busy}
          onConnect={connect}
          onBack={settings ? () => setScreen('board') : undefined}
          onDisconnect={disconnect}
        />
      )}
      {screen === 'suggest' && (
        <Suggest
          docs={docs}
          llmKey={settings?.llmKey ?? ''}
          onError={fail}
          onDone={async (list) => {
            await addTopics(list)
            setScreen('board')
          }}
        />
      )}
      {screen === 'board' &&
        (ready ? (
          <Board
            docs={docs}
            topics={topics}
            vectors={vectors}
            choices={choices}
            busy={!!busy}
            settings={settings}
            onConnect={connect}
            onDisconnect={disconnect}
            onScreen={setScreen}
            onSync={() => runSync(settings!)}
            onArchive={archive}
            onMove={(docId, from, to) =>
              choose(docId, (c) => {
                // Taking a card out of a topic teaches that topic what does not belong.
                const not = new Set(c.not)
                if (from && from !== to) not.add(from)
                not.delete(to)
                return { ...c, pin: to, not: [...not] }
              })
            }
            onRemoveTopic={removeTopic}
          />
        ) : (
          <p className="panel">Opening your saved board. A new topic may first need the matching model (about 200 MB, downloaded once).</p>
        ))}
      {screen === 'topic' && (
        <NewTopic
          docs={docs}
          topics={topics}
          vectors={vectors}
          choices={choices}
          llmKey={settings?.llmKey ?? ''}
          onError={fail}
          onCancel={() => setScreen('board')}
          onCreate={async (topic, picked, rejected) => {
            const [added] = await addTopics([topic])
            await db.transaction('rw', db.choices, async () => {
              for (const id of picked) {
                await db.choices.put({ ...(choices.get(id) ?? { docId: id, not: [] }), pin: added.id })
              }
              for (const id of rejected) {
                const c = choices.get(id) ?? { docId: id, not: [] }
                await db.choices.put({ ...c, not: [...c.not, added.id] })
              }
            })
            await reload()
            setScreen('board')
          }}
        />
      )}
    </>
  )
}
