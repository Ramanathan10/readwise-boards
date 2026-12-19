import type { DB } from './db'
import { docText } from './match'
import type { Reader } from './readwise'
import type { Doc, Embed, Location, ReaderDoc } from './types'

/** Highlights and notes come back as documents with a parent. They are not cards. */
const isCard = (d: ReaderDoc) => !d.parent_id && d.category !== 'highlight' && d.category !== 'note'

export async function sync(db: DB, reader: Reader, embed: Embed, locations: Location[], full: boolean, progress: (s: string) => void) {
  const since = full ? undefined : (await db.meta.get('cursor'))?.value
  const wanted = (d: ReaderDoc) => isCard(d) && (locations as string[]).includes(d.location)

  progress('Fetching from Readwise (large libraries can take a few minutes)…')
  let fetched: ReaderDoc[] = []
  if (since) {
    // No location filter: a document moved out of the chosen locations must be seen to be removed.
    fetched = await reader.list({ updatedAfter: since })
  } else {
    for (const location of locations) fetched = fetched.concat(await reader.list({ location }))
  }

  await db.transaction('rw', db.docs, db.meta, async () => {
    const old = new Map((await db.docs.toArray()).map((d) => [d.id, d]))
    if (!since) await db.docs.clear()
    await db.docs.bulkDelete(fetched.filter((d) => !wanted(d)).map((d) => d.id))
    await db.docs.bulkPut(
      fetched.filter(wanted).map((d): Doc => ({ ...d, vector: old.get(d.id)?.vector, embedded: old.get(d.id)?.embedded })),
    )
    const newest = fetched.reduce((max, d) => (Date.parse(d.updated_at) > Date.parse(max) ? d.updated_at : max), since ?? '1970-01-01T00:00:00Z')
    await db.meta.put({ key: 'cursor', value: newest })
  })

  await embedDocs(db, embed, progress)
}

export async function embedDocs(db: DB, embed: Embed, progress: (s: string) => void) {
  const stale = (await db.docs.toArray()).filter((d) => !d.vector || d.embedded !== docText(d))
  const size = 16
  for (let i = 0; i < stale.length; i += size) {
    progress(`Reading ${Math.min(i + size, stale.length)} of ${stale.length} documents on this device…`)
    const batch = stale.slice(i, i + size)
    const vectors = await embed(batch.map(docText))
    await db.docs.bulkPut(batch.map((d, j) => ({ ...d, vector: vectors[j], embedded: docText(d) })))
  }
}
