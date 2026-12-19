import Dexie, { type EntityTable } from 'dexie'
import type { Choice, Doc, Topic } from './types'

export type DB = Dexie & {
  docs: EntityTable<Doc, 'id'>
  topics: EntityTable<Topic, 'id'>
  choices: EntityTable<Choice, 'docId'>
  meta: EntityTable<{ key: string; value: string }, 'key'>
}

export function openDb(name: string): DB {
  const db = new Dexie(name) as DB
  db.version(1).stores({ docs: 'id', topics: 'id', choices: 'docId', meta: 'key' })
  return db
}
