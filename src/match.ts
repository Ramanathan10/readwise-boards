import type { Choice, Doc, Topic } from './types'

/** Cosine scores for all-MiniLM-L6-v2: short topic text against title and summary. */
export const MATCH = 0.3
export const BORDERLINE = 0.2

export const docText = (d: Doc) =>
  [d.title, d.summary, d.site_name, ...tagNames(d)].filter(Boolean).join('. ').slice(0, 1500)

export const topicText = (t: Pick<Topic, 'name' | 'description'>) => [t.name, t.description].filter(Boolean).join('. ')

export const tagNames = (d: Doc) => Object.values(d.tags ?? {}).map((t) => t.name)

/** Vectors are normalised, so the dot product is the cosine. */
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)

/** A Readwise tag with the topic's name is the user's own filing and outranks any similarity. */
export function score(doc: Doc, topic: Topic, vector: number[] | undefined): number {
  const similarity = doc.vector && vector ? dot(doc.vector, vector) : 0
  const tagged = tagNames(doc).some((n) => n.toLowerCase() === topic.name.toLowerCase())
  return tagged ? 1 + similarity : similarity
}

export interface Placement {
  primary: string
  also: string[]
}

export function place(doc: Doc, topics: Topic[], vectors: Map<string, number[]>, choice?: Choice): Placement {
  const ranked = topics
    .filter((t) => !choice?.not.includes(t.id))
    .map((t) => ({ id: t.id, s: score(doc, t, vectors.get(t.id)) }))
    .filter((r) => r.s >= MATCH)
    .sort((a, b) => b.s - a.s)
    .map((r) => r.id)
  const pin = choice?.pin
  const pinned = pin === '' || (pin !== undefined && topics.some((t) => t.id === pin))
  const primary = pinned ? pin! : (ranked[0] ?? '')
  return { primary, also: ranked.filter((id) => id !== primary).slice(0, 2) }
}

export function suggestFromTags(docs: Doc[], limit = 8): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const d of docs) for (const n of tagNames(d)) counts.set(n, (counts.get(n) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .filter((s) => s.count > 1)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit)
}
