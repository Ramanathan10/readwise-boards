import type { DB } from './db'
import { isPhone, tryGpu } from './device'
import { docText } from './match'
import type { Reader } from './readwise'
import type { Doc, Embed, Location, ReaderDoc } from './types'

/** Highlights and notes come back as documents with a parent. They are not cards. */
const isCard = (d: ReaderDoc) => !d.parent_id && d.category !== 'highlight' && d.category !== 'note'

/**
 * Reads the whole list every time: asking Readwise only for changes never reports deletions.
 * Stored vectors are reused, so only new or edited documents are read by the model.
 */
export async function sync(db: DB, reader: Reader, embed: Embed, locations: Location[], progress: (s: string) => void) {
  progress('Fetching from Readwise (large libraries can take a few minutes)…')
  let fetched: ReaderDoc[] = []
  for (const location of locations) fetched = fetched.concat(await reader.list({ location }))

  await db.transaction('rw', db.docs, async () => {
    const old = new Map((await db.docs.toArray()).map((d) => [d.id, d]))
    await db.docs.clear()
    await db.docs.bulkPut(
      fetched.filter(isCard).map((d): Doc => ({ ...d, vector: old.get(d.id)?.vector, embedded: old.get(d.id)?.embedded })),
    )
  })

  await embedDocs(db, embed, progress)
}

export async function embedDocs(db: DB, embed: Embed, progress: (s: string) => void) {
  const stale = (await db.docs.toArray()).filter((d) => !d.vector || d.embedded !== docText(d))
  const size = isPhone && !tryGpu ? 2 : 8
  for (let i = 0; i < stale.length; i += size) {
    progress(`Reading ${Math.min(i + size, stale.length)} of ${stale.length} documents on this device…`)
    const batch = stale.slice(i, i + size)
    const vectors = await embed(batch.map(docText))
    await db.docs.bulkPut(batch.map((d, j) => ({ ...d, vector: vectors[j], embedded: docText(d) })))
  }
}

/** Topic vectors are saved so a reopened board does not wait for the model to load. */
export async function topicVectors(db: DB, embed: Embed, texts: string[]) {
  const key = 'topicVectors:embeddinggemma-2'
  const saved = new Map<string, number[]>(JSON.parse((await db.meta.get(key))?.value ?? '[]'))
  const missing = texts.filter((t) => !saved.has(t))
  if (missing.length) {
    const vectors = await embed(missing)
    missing.forEach((t, i) => saved.set(t, vectors[i]))
    await db.meta.put({ key, value: JSON.stringify(texts.map((t) => [t, saved.get(t)])) })
  }
  return texts.map((t) => saved.get(t)!)
}
