import { describe, expect, it, vi } from 'vitest'
import { learn, MATCH, place, suggestFromTags } from './match'
import { readwise } from './readwise'
import type { Doc, Topic } from './types'

const doc = (over: Partial<Doc> = {}): Doc => ({
  id: 'd', url: '', title: 't', summary: '', site_name: '', category: 'article', location: 'later', tags: {},
  reading_time: null, parent_id: null, saved_at: '', updated_at: '', vector: [1, 0], ...over,
})
const topic = (id: string, name = id): Topic => ({ id, name, description: '', order: 0 })
const vectors = new Map([['near', [1, 0]], ['mid', [0.8, 0.6]], ['far', [0, 1]]])
const topics = [topic('far'), topic('mid'), topic('near')]

describe('place', () => {
  it('files under the closest topic and lists the others that match', () => {
    expect(place(doc(), topics, vectors)).toEqual({ primary: 'near', also: ['mid'] })
  })
  it('leaves a document below the threshold unfiled', () => {
    expect(place(doc({ vector: [MATCH - 0.01, 0] }), [topic('near')], vectors).primary).toBe('')
  })
  it('lets a manual move win, including to Unfiled', () => {
    expect(place(doc(), topics, vectors, { docId: 'd', pin: 'far', not: [] }).primary).toBe('far')
    expect(place(doc(), topics, vectors, { docId: 'd', pin: '', not: [] }).primary).toBe('')
  })
  it('ignores rejected topics and pins to deleted ones', () => {
    expect(place(doc(), topics, vectors, { docId: 'd', pin: 'gone', not: ['near'] }).primary).toBe('mid')
  })
  it('learns from moves: similar documents follow in, or stay out', () => {
    const low = doc({ id: 'new', vector: [MATCH - 0.05, Math.sqrt(1 - (MATCH - 0.05) ** 2)] })
    const near = [topic('near')]
    const example = doc({ id: 'moved', vector: low.vector })
    const into = learn([example], new Map([['moved', { docId: 'moved', pin: 'near', not: [] }]]))
    expect(place(low, near, vectors).primary).toBe('')
    expect(place(low, near, vectors, undefined, into).primary).toBe('near')
    const mid = doc({ vector: [0.8, 0.6] })
    const out = learn([doc({ id: 'moved', vector: [0.8, 0.6] })], new Map([['moved', { docId: 'moved', pin: '', not: ['near'] }]]))
    expect(place(mid, near, vectors).primary).toBe('near')
    expect(place(mid, near, vectors, undefined, out).primary).toBe('')
  })
  it('puts a matching Readwise tag above similarity', () => {
    const tagged = doc({ tags: { far: { name: 'Far' } } })
    expect(place(tagged, topics, vectors).primary).toBe('far')
  })
})

it('suggests tags used more than once, most used first', () => {
  const t = (...names: string[]) => doc({ tags: Object.fromEntries(names.map((n) => [n, { name: n }])) })
  expect(suggestFromTags([t('AI', 'Solo'), t('AI', 'Work'), t('Work'), t('AI')])).toEqual([
    { name: 'AI', count: 3 },
    { name: 'Work', count: 2 },
  ])
})

describe('readwise client', () => {
  const json = (body: unknown, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers })

  it('follows page cursors and waits out rate limits', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(json({ results: [{ id: 'a' }], nextPageCursor: 'next' }))
      .mockResolvedValueOnce(json({}, 429, { 'Retry-After': '7' }))
      .mockResolvedValueOnce(json({ results: [{ id: 'b' }] }))
    const wait = vi.fn().mockResolvedValue(undefined)
    const docs = await readwise('secret', fetcher, wait).list({ location: 'later' })
    expect(docs.map((d) => d.id)).toEqual(['a', 'b'])
    expect(wait).toHaveBeenCalledWith(7000)
    expect(fetcher.mock.calls[2][0]).toContain('pageCursor=next')
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBe('Token secret')
  })
  it('reports a bad token', async () => {
    const fetcher = vi.fn().mockResolvedValue(json({}, 401))
    expect(await readwise('x', fetcher).check()).toBe(false)
    await expect(readwise('x', fetcher).list({})).rejects.toThrow('rejected the token')
  })
})
