import { expect, it } from 'vitest'
import { sortBy, type Sort } from './sort'
import type { Doc } from './types'

const d = (id: string, published_date: string | null, word_count: number | null) => ({ id, published_date, word_count }) as Doc
const docs = [d('old-long', '2020-01-01', 9000), d('unknown', null, null), d('new-short', '2026-01-01', 100)]
const ids = (sort: Sort) => sortBy(docs, (x) => x, sort).map((x) => x.id)

it('sorts by published date or length, with unknowns last', () => {
  expect(ids('saved')).toEqual(['old-long', 'unknown', 'new-short'])
  expect(ids('newest')).toEqual(['new-short', 'old-long', 'unknown'])
  expect(ids('oldest')).toEqual(['old-long', 'new-short', 'unknown'])
  expect(ids('shortest')).toEqual(['new-short', 'old-long', 'unknown'])
  expect(ids('longest')).toEqual(['old-long', 'new-short', 'unknown'])
})
