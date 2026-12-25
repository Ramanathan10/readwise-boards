import { shortSite } from '../appearance'
import { ALIKE } from '../match'
import type { Doc } from '../types'

export const VIEWS = { board: 'Board', list: 'List', queue: 'Queue', triage: 'Triage', timeline: 'Timeline', sources: 'Sources', map: 'Map' } as const
export type View = keyof typeof VIEWS
export const parseView = (raw: string | null): View => (raw && Object.hasOwn(VIEWS, raw) ? (raw as View) : 'board')

/** A document with the topic it sits under. */
export interface Placed {
  doc: Doc
  primary: string
  also: string[]
}

/** Readwise gives text such as "1 hr 13 mins". Word count stands in when there is none. */
export function minutes(d: Doc): number | null {
  const text = d.reading_time ?? ''
  const hours = Number(/(\d+)\s*h/.exec(text)?.[1] ?? 0)
  const mins = Number(/(\d+)\s*m/.exec(text)?.[1] ?? 0)
  if (hours || mins) return hours * 60 + mins
  return d.word_count ? Math.max(1, Math.round(d.word_count / 240)) : null
}

/** What fits in the time: one per topic first, then whatever else fits, newest first. */
export function pickQueue(items: Placed[], budget: number): Placed[] {
  const open = items
    .filter((p) => p.doc.location !== 'archive' && minutes(p.doc) !== null)
    .sort((a, b) => b.doc.saved_at.localeCompare(a.doc.saved_at))
  const picked = new Set<Placed>()
  const topics = new Set<string>()
  let left = budget
  for (const onePerTopic of [true, false]) {
    for (const p of open) {
      const m = minutes(p.doc)!
      if (picked.has(p) || m > left || (onePerTopic && topics.has(p.primary))) continue
      picked.add(p)
      topics.add(p.primary)
      left -= m
    }
  }
  return open.filter((p) => picked.has(p))
}

export const AGES = ['Today', 'Yesterday', 'Past week', 'Past month', 'Older'] as const

/** By calendar day where the reader is, so "Today" means since midnight. */
export function age(iso: string, now: number): (typeof AGES)[number] {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0)
  const days = Math.round((midnight(now) - midnight(Date.parse(iso))) / 86_400_000)
  return AGES[days <= 0 ? 0 : days === 1 ? 1 : days < 7 ? 2 : days < 30 ? 3 : 4]
}

export function sources(items: Placed[], now: number) {
  const by = new Map<string, { name: string; items: Placed[]; archived: number; stale: number }>()
  for (const p of items) {
    const name = shortSite(p.doc.site_name) || 'Unknown'
    const s = by.get(name) ?? by.set(name, { name, items: [], archived: 0, stale: 0 }).get(name)!
    s.items.push(p)
    if (p.doc.location === 'archive') s.archived++
    else if (now - Date.parse(p.doc.saved_at) > 30 * 86_400_000) s.stale++
  }
  return [...by.values()].sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name))
}

/** Each document's two closest others, where they are close enough to be about the same thing. */
export function nearest(docs: Doc[]): [number, number][] {
  const edges = new Map<string, [number, number]>()
  docs.forEach((a, i) => {
    if (!a.vector) return
    const close: [number, number][] = []
    docs.forEach((b, j) => {
      if (i === j || b.vector?.length !== a.vector!.length) return
      let s = 0
      for (let k = 0; k < a.vector!.length; k++) s += a.vector![k] * b.vector![k]
      if (s >= ALIKE) close.push([s, j])
    })
    for (const [, j] of close.sort((x, y) => y[0] - x[0]).slice(0, 2)) edges.set(`${Math.min(i, j)}-${Math.max(i, j)}`, [Math.min(i, j), Math.max(i, j)])
  })
  return [...edges.values()]
}

/** Force-directed positions in 0..1. It starts from a fixed spiral, so the same graph always draws the same way. */
export function layout(count: number, edges: [number, number][], steps = 250): [number, number][] {
  const at: [number, number][] = Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / count) / 2
    return [r * Math.cos(i * 2.39996), r * Math.sin(i * 2.39996)]
  })
  const k = Math.sqrt(1 / Math.max(count, 1))
  for (let step = 0; step < steps; step++) {
    const push = at.map(([x, y]) => [-x * 2, -y * 2])
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = at[i][0] - at[j][0]
        const dy = at[i][1] - at[j][1]
        const f = (k * k) / Math.max(dx * dx + dy * dy, 1e-6)
        push[i][0] += dx * f
        push[i][1] += dy * f
        push[j][0] -= dx * f
        push[j][1] -= dy * f
      }
    }
    for (const [i, j] of edges) {
      const dx = at[i][0] - at[j][0]
      const dy = at[i][1] - at[j][1]
      const f = Math.hypot(dx, dy) / k
      push[i][0] -= dx * f
      push[i][1] -= dy * f
      push[j][0] += dx * f
      push[j][1] += dy * f
    }
    // Moves get smaller with each step so the picture settles.
    const limit = 0.05 * (1 - step / steps) + 0.001
    at.forEach((p, i) => {
      const [x, y] = push[i]
      const len = Math.hypot(x, y) || 1
      p[0] += (x / len) * Math.min(len, limit)
      p[1] += (y / len) * Math.min(len, limit)
    })
  }
  const span = (axis: 0 | 1) => {
    const all = at.map((p) => p[axis])
    const min = Math.min(...all)
    const size = Math.max(...all) - min
    return (v: number) => (size ? (v - min) / size : 0.5)
  }
  const x = span(0)
  const y = span(1)
  return at.map((p) => [x(p[0]), y(p[1])])
}

/**
 * The list endpoint gives /read/<id>, but Reader's website puts the location first, as in /later/read/<id>.
 * Built when shown, so a document archived here links to its new place without a sync.
 */
export function safeLink(d: Doc) {
  if (!d.url.startsWith('https://')) return ''
  return d.url.replace(/^https:\/\/read\.readwise\.io\/read\//, `https://read.readwise.io/${d.location}/read/`)
}
