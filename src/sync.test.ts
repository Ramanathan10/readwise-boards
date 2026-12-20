import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { openDb } from './db'
import type { Reader } from './readwise'
import { sync } from './sync'
import type { ReaderDoc } from './types'

const doc = (id: string, over: Partial<ReaderDoc> = {}): ReaderDoc => ({
  id, url: '', title: id, summary: '', site_name: '', category: 'article', location: 'later', tags: {},
  reading_time: null, parent_id: null, saved_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', ...over,
})

it('skips highlights, embeds only what changed, and drops documents deleted or moved out of scope', async () => {
  const db = openDb('test')
  let library = [doc('a'), doc('b'), doc('c'), doc('h', { category: 'highlight', parent_id: 'a' })]
  const reader: Reader = {
    check: async () => true,
    archive: async () => {},
    list: async ({ location }) => library.filter((d) => !location || d.location === location),
  }
  const embedded: string[] = []
  const embed = async (texts: string[]) => (embedded.push(...texts), texts.map(() => [1]))

  await sync(db, reader, embed, ['later'], () => {})
  expect((await db.docs.toArray()).map((d) => d.id)).toEqual(['a', 'b', 'c'])
  expect(embedded).toHaveLength(3)

  // a is archived, c is deleted in Reader, b is untouched.
  library = [doc('a', { location: 'archive' }), doc('b')]
  await sync(db, reader, embed, ['later'], () => {})
  expect((await db.docs.toArray()).map((d) => d.id)).toEqual(['b'])
  expect(embedded).toHaveLength(3)
})
