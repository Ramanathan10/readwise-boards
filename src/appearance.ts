import { useState } from 'react'

export const THEMES = { white: 'White', ink: 'OLED', sepia: 'Sepia', sage: 'Sage', mist: 'Mist' } as const
export const SIZES = { compressed: 'Compressed', balanced: 'Balanced', expanded: 'Expanded' } as const

export interface Look {
  theme: keyof typeof THEMES
  size: keyof typeof SIZES
}

// index.html reads this key before the first paint, so keep the two in step.
const KEY = 'readwise-boards-look'
const DEFAULT: Look = { theme: 'white', size: 'balanced' }

export function parseLook(raw: string | null): Look {
  try {
    const saved = JSON.parse(raw ?? '{}') as Partial<Look>
    return {
      theme: saved.theme && Object.hasOwn(THEMES, saved.theme) ? saved.theme : DEFAULT.theme,
      size: saved.size && Object.hasOwn(SIZES, saved.size) ? saved.size : DEFAULT.size,
    }
  } catch {
    return DEFAULT
  }
}

export const loadLook = () => parseLook(localStorage.getItem(KEY))

export function saveLook(look: Look) {
  localStorage.setItem(KEY, JSON.stringify(look))
  document.documentElement.dataset.theme = look.theme
  // The phone's status bar takes the page colour.
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
}

/** "today", "4 days ago", "2 months ago". */
export function ago(iso: string, now: number) {
  const days = Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000))
  const f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (days < 7) return f.format(-days, 'day')
  if (days < 30) return f.format(-Math.floor(days / 7), 'week')
  if (days < 365) return f.format(-Math.floor(days / 30), 'month')
  return f.format(-Math.floor(days / 365), 'year')
}

/** "X (formerly Twitter)" reads as "X" where space is tight. */
export const shortSite = (site: string | null) => (site ?? '').replace(/\s*\([^)]*\)\s*$/, '')

/** The domain a document came from, or '' for an email, upload or anything else with no web address. */
export function domain(source: string | null | undefined) {
  try {
    const { protocol, hostname } = new URL(source ?? '')
    return /^https?:$/.test(protocol) ? hostname.replace(/^www\./, '') : ''
  } catch {
    return ''
  }
}

const plain = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[\s.…]+$/, '').trim()

/** How many characters a summary adds to a title it starts with; null when it does not start with it. */
export function extraText(title: string | null, summary: string | null) {
  const t = plain(title ?? '')
  const s = plain(summary ?? '')
  return t && s.startsWith(t) ? s.length - t.length : null
}

export function useLook() {
  const [look, setLook] = useState(loadLook)
  const change = (next: Look) => {
    saveLook(next)
    setLook(next)
  }
  return [look, change] as const
}
