import { expect, it } from 'vitest'
import { ago, parseLook } from './appearance'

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
