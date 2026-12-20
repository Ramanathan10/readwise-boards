import type { Location } from './types'

export interface Settings {
  token: string
  llmKey: string
  locations: Location[]
}

export const DEMO = new URLSearchParams(location.search).has('demo')
const KEY = DEMO ? 'readwise-boards-demo' : 'readwise-boards'

export function loadSettings(): Settings | null {
  const raw = localStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as Settings) : null
}
export const saveSettings = (s: Settings) => localStorage.setItem(KEY, JSON.stringify(s))
export const clearSettings = () => localStorage.removeItem(KEY)
export const DB_NAME = KEY
