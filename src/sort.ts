import type { Doc } from './types'

export const SORTS = {
  saved: 'Recently saved',
  newest: 'Published: newest',
  oldest: 'Published: oldest',
  shortest: 'Read time: shortest',
  longest: 'Read time: longest',
}
export type Sort = keyof typeof SORTS

/** Word count stands in for reading time: Readwise's "1 hr 13 mins" text does not sort. */
const value = (d: Doc, sort: Sort) =>
  sort === 'newest' || sort === 'oldest' ? Date.parse(String(d.published_date ?? '')) : (d.word_count || NaN)

/** Documents missing the value go last in either direction. 'saved' keeps the order they came in. */
export function sortBy<T>(items: T[], docOf: (item: T) => Doc, sort: Sort): T[] {
  if (sort === 'saved') return items
  const sign = sort === 'newest' || sort === 'longest' ? -1 : 1
  return [...items].sort((a, b) => {
    const x = value(docOf(a), sort)
    const y = value(docOf(b), sort)
    if (Number.isNaN(x) || Number.isNaN(y)) return Number(Number.isNaN(x)) - Number(Number.isNaN(y))
    return sign * (x - y)
  })
}
