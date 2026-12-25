import { expect, it } from 'vitest'
import type { Doc } from '../types'
import { age, layout, minutes, nearest, parseView, pickQueue, sources, type Placed, safeLink } from './model'

const doc = (id: string, more: Partial<Doc> = {}): Doc => ({
  id, url: '', title: id, summary: null, site_name: 'A', category: 'article', location: 'later', tags: null,
  reading_time: '5 mins', parent_id: null, saved_at: '2026-12-20T09:00:00', updated_at: '2026-12-20T09:00:00', ...more,
})
const item = (id: string, primary = '', more: Partial<Doc> = {}): Placed => ({ doc: doc(id, more), primary, also: [] })

it('falls back to the board for an unknown view', () => {
  expect(parseView('toString')).toBe('board')
  expect(parseView('map')).toBe('map')
})

it('reads hours and minutes, then falls back to words', () => {
  expect(minutes(doc('a', { reading_time: '1 hr 13 mins' }))).toBe(73)
  expect(minutes(doc('a', { reading_time: null, word_count: 480 }))).toBe(2)
  expect(minutes(doc('a', { reading_time: null }))).toBeNull()
})

it('fills the time with one per topic first and leaves archived documents out', () => {
  const items = [item('a', 'x'), item('b', 'x'), item('c', 'y'), item('d', 'z', { location: 'archive' })]
  expect(pickQueue(items, 10).map((p) => p.doc.id)).toEqual(['a', 'c'])
  expect(pickQueue(items, 15).map((p) => p.doc.id)).toEqual(['a', 'b', 'c'])
})

it('groups by calendar day', () => {
  const now = Date.parse('2026-12-20T00:30:00')
  expect(age('2026-12-20T00:10:00', now)).toBe('Today')
  expect(age('2026-12-19T23:50:00', now)).toBe('Yesterday')
  expect(age('2026-12-14T12:00:00', now)).toBe('Past week')
  expect(age('2026-10-01T12:00:00', now)).toBe('Older')
})

it('counts each source', () => {
  const now = Date.parse('2026-12-20T12:00:00')
  const [first] = sources([item('a'), item('b', '', { location: 'archive' }), item('c', '', { saved_at: '2026-01-01T00:00:00' }), item('d', '', { site_name: null })], now)
  expect([first.name, first.items.length, first.archived, first.stale]).toEqual(['A', 3, 1, 1])
})

it('links only documents that are alike', () => {
  const docs = [doc('a', { vector: [1, 0] }), doc('b', { vector: [0.99, 0.1] }), doc('c', { vector: [0, 1] }), doc('d')]
  expect(nearest(docs)).toEqual([[0, 1]])
})

it('lays a graph out the same way every time, inside the frame', () => {
  const a = layout(6, [[0, 1], [2, 3]])
  expect(layout(6, [[0, 1], [2, 3]])).toEqual(a)
  expect(a.flat().every((v) => v >= 0 && v <= 1)).toBe(true)
  expect(layout(1, [])).toEqual([[0.5, 0.5]])
})

it('links to the place in Reader where the document is', () => {
  const link = (location: string, url = 'https://read.readwise.io/read/abc') => safeLink({ url, location } as Parameters<typeof safeLink>[0])
  expect(link('new')).toBe('https://read.readwise.io/new/read/abc')
  expect(link('later')).toBe('https://read.readwise.io/later/read/abc')
  expect(link('archive')).toBe('https://read.readwise.io/archive/read/abc')
  expect(link('later', 'https://example.com/read/abc')).toBe('https://example.com/read/abc')
  expect(link('later', 'javascript:alert(1)')).toBe('')
})
