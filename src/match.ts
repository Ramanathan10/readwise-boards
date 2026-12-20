import type { Choice, Doc, Topic } from './types'

/** Cosine scores for EmbeddingGemma 2: a topic as a search query against a document. */
export const MATCH = 0.69
export const BORDERLINE = 0.65

/** Two documents closer than this are about the same thing. On a 1,000-document library about 4% of random pairs are. */
export const ALIKE = 0.75

/** EmbeddingGemma expects these prefixes. A change to either text makes stored vectors stale. */
export const docText = (d: Doc) =>
  `title: ${d.title || 'none'} | text: ${[d.summary, d.site_name, ...tagNames(d)].filter(Boolean).join('. ').slice(0, 1500)}`

export const topicLabel = (t: Pick<Topic, 'name' | 'description'>) => [t.name, t.description].filter(Boolean).join('. ')
export const topicText = (t: Pick<Topic, 'name' | 'description'>) => `task: search result | query: ${topicLabel(t)}`

export const tagNames = (d: Doc) => Object.values(d.tags ?? {}).map((t) => t.name)

/** Vectors are normalised, so the dot product is the cosine. */
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)

/** What the user's moves say about each topic: documents put into it and documents taken out of it. */
export type Learned = Map<string, { yes: number[][]; no: number[][] }>

export function learn(docs: Doc[], choices: Map<string, Choice>): Learned {
  const learned: Learned = new Map()
  const of = (id: string) => learned.get(id) ?? learned.set(id, { yes: [], no: [] }).get(id)!
  for (const d of docs) {
    const c = choices.get(d.id)
    if (!c || !d.vector) continue
    if (c.pin) of(c.pin).yes.push(d.vector)
    for (const id of c.not) of(id).no.push(d.vector)
  }
  return learned
}

/** How far past ALIKE the closest example is. */
const pull = (v: number[], examples: number[][]) =>
  examples.reduce((max, e) => (e.length === v.length ? Math.max(max, dot(v, e) - ALIKE) : max), 0)

/** A Readwise tag with the topic's name is the user's own filing and outranks any similarity. */
export function score(doc: Doc, topic: Topic, vector: number[] | undefined, learned?: Learned): number {
  // Vectors left over from another model have another length and mean nothing here.
  const similarity = doc.vector && vector && doc.vector.length === vector.length ? dot(doc.vector, vector) : 0
  const moves = learned?.get(topic.id)
  const lesson = doc.vector && moves ? pull(doc.vector, moves.yes) - pull(doc.vector, moves.no) : 0
  const tagged = tagNames(doc).some((n) => n.toLowerCase() === topic.name.toLowerCase())
  return (tagged ? 1 : 0) + similarity + lesson
}

export interface Placement {
  primary: string
  also: string[]
}

export function place(doc: Doc, topics: Topic[], vectors: Map<string, number[]>, choice?: Choice, learned?: Learned): Placement {
  const ranked = topics
    .filter((t) => !choice?.not.includes(t.id))
    .map((t) => ({ id: t.id, s: score(doc, t, vectors.get(t.id), learned) }))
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
