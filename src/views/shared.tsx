import type { Look } from '../appearance'
import { Card } from '../Card'
import type { Doc, Topic } from '../types'
import type { Placed } from './model'

export interface ViewProps {
  placed: Placed[]
  topics: Topic[]
  columns: { id: string; name: string }[]
  now: number
  onArchive: (d: Doc) => void
  onMove: (docId: string, from: string, to: string) => void
}

export function Item({ p, size = 'compressed', columns, now, onArchive, onMove }: { p: Placed; size?: Look['size'] } & Omit<ViewProps, 'placed' | 'topics'>) {
  const names = p.also.map((id) => columns.find((c) => c.id === id)?.name).filter((n) => n !== undefined)
  return <Card doc={p.doc} size={size} now={now} column={p.primary} columns={columns} also={names} onArchive={onArchive} onMove={(to) => onMove(p.doc.id, p.primary, to)} />
}


export const Empty = ({ children }: { children: string }) => <p className="empty mute">{children}</p>
