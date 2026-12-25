import { expect, it } from 'vitest'
import { domain, ago, extraText, parseLook, shortSite } from './appearance'

it('falls back to the defaults for missing or bad saved values', () => {
  const fallback = { theme: 'white', size: 'balanced' }
  expect(parseLook(null)).toEqual(fallback)
  expect(parseLook('not json')).toEqual(fallback)
  expect(parseLook('{"theme":"toString","size":"huge"}')).toEqual(fallback)
  expect(parseLook('{"theme":"ink","size":"expanded"}')).toEqual({ theme: 'ink', size: 'expanded' })
})

it('says how long ago something was saved', () => {
  const now = Date.parse('2026-12-20T12:00:00Z')
  expect(ago('2026-12-20T09:00:00Z', now)).toBe('today')
  expect(ago('2026-12-16T09:00:00Z', now)).toBe('4 days ago')
  expect(ago('2026-12-06T09:00:00Z', now)).toBe('2 weeks ago')
})

it('spots a summary that repeats the title', () => {
  expect(extraText('Four reads, all in one…', 'Four reads,  all in one screen')).toBe(7)
  expect(extraText('Four reads', 'A routine for the weekend')).toBeNull()
  expect(extraText(null, 'A summary')).toBeNull()
})

it('shortens a site name', () => {
  expect(shortSite('X (formerly Twitter)')).toBe('X')
  expect(shortSite(null)).toBe('')
})

it('takes only the domain from a source address', () => {
  expect(domain('https://www.youtube.com/watch?v=abc')).toBe('youtube.com')
  expect(domain('https://name.substack.com/p/post?access_token=secret')).toBe('name.substack.com')
  expect(domain('mailto:reader-forwarded-email/abc')).toBe('')
  expect(domain(null)).toBe('')
})
