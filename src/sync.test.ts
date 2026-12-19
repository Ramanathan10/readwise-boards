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

it('skips highlights, embeds only what changed, and drops documents moved out of scope', async () => {
  const db = openDb('test')
  let library = [doc('a'), doc('b'), doc('h', { category: 'highlight', parent_id: 'a' })]
  const reader: Reader = {
    check: async () => true,
    archive: async () => {},
    list: async ({ location, updatedAfter }) =>
      library.filter((d) => (!location || d.location === location) && (!updatedAfter || d.updated_at > updatedAfter)),
  }
  const embedded: string[] = []
  const embed = async (texts: string[]) => (embedded.push(...texts), texts.map(() => [1]))

  await sync(db, reader, embed, ['later'], false, () => {})
  expect((await db.docs.toArray()).map((d) => d.id)).toEqual(['a', 'b'])
  expect(embedded).toEqual(['a', 'b'])

  library = [doc('a', { location: 'archive', updated_at: '2026-02-01T00:00:00Z' }), doc('b', { updated_at: '2026-02-02T00:00:00Z' })]
  await sync(db, reader, embed, ['later'], false, () => {})
  expect((await db.docs.toArray()).map((d) => d.id)).toEqual(['b'])
  expect(embedded).toEqual(['a', 'b'])
  expect((await db.meta.get('cursor'))?.value).toBe('2026-02-02T00:00:00Z')
})
