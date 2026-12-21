import { useState, type ReactNode, type ToggleEvent } from 'react'
import { SIZES, THEMES, type Look } from './appearance'
import { Connect } from './Connect'
import type { Settings } from './settings'
import { LOCATION_LABEL } from './types'
import { VIEWS, type View } from './views/model'

/** Views whose cards follow the card size. Triage is always expanded and List has no cards. */
const SIZED: View[] = ['board', 'queue', 'timeline', 'sources', 'map']

const TIMES = { 0: 'Any time', 7: 'Past week', 30: 'Past month' } as const

interface Props {
  view: View
  onView: (view: View) => void
  count: number
  where: string
  onWhere: (where: string) => void
  days: number
  onDays: (days: number) => void
  look: Look
  onLook: (look: Look) => void
  settings: Settings | null
  busy: boolean
  onSync: () => void
  onTopic: () => void
  onConnect: (s: Settings) => void
  onDisconnect: () => void
}

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

function Chips({ title, options, value, onPick, swatch, disabled }: { title: string; options: Record<string, string>; value: string; onPick: (v: string) => void; swatch?: boolean; disabled?: boolean }) {
  return (
    <div role="group" aria-label={title}>
      <div className="cap">{title}</div>
      <div className="chips">
        {Object.entries(options).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={value === id} disabled={disabled} onClick={() => onPick(id)}>
            {swatch && <span className="dot" data-swatch={id} />}
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** A panel opened by one of the bar's buttons. On wide screens it hangs below the bar. */
function Panel({ id, label, children, onClose }: { id: string; label: string; children: ReactNode; onClose?: () => void }) {
  const toggle = (e: ToggleEvent<HTMLDivElement>) => {
    if (e.newState === 'closed') return onClose?.()
    const bar = document.querySelector('.bar')!.getBoundingClientRect()
    e.currentTarget.style.setProperty('--top', `${bar.bottom + 8}px`)
  }
  return <div id={id} className="pop" popover="auto" role="dialog" aria-label={label} onBeforeToggle={toggle}>{children}</div>
}

export function TopBar({ view, onView, count, where, onWhere, days, onDays, look, onLook, settings, busy, onSync, onTopic, onConnect, onDisconnect }: Props) {
  // A new key throws away unsaved edits when the settings panel closes.
  const [edit, setEdit] = useState(0)
  const chosen = [where && LOCATION_LABEL[where as keyof typeof LOCATION_LABEL], days && TIMES[days as keyof typeof TIMES]].filter(Boolean).join(' · ')

  return (
    <header className="bar">
      <div className="brand">
        <h1>Readwise Board</h1>
        <div className="mute">{count.toLocaleString('en')} documents</div>
      </div>
      <nav className="actions" aria-label="Board">
        <button type="button" popoverTarget="view" aria-label={`View: ${VIEWS[view]}`}>
          <Icon><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="11" rx="1" /><rect x="17" y="4" width="4" height="14" rx="1" /></Icon>
          <span>{VIEWS[view]}</span>
        </button>
        <button type="button" popoverTarget="filter" aria-label={chosen ? `Filter: ${chosen}` : 'Filter'} data-active={chosen ? '' : undefined}>
          <Icon><path d="M4 6h16M7 12h10M10 18h4" /></Icon>
          <span>{chosen || 'Filter'}</span>
        </button>
        <button type="button" popoverTarget="appearance" aria-label="Appearance">
          <b aria-hidden="true">Aa</b>
          <span>Appearance</span>
        </button>
        <button type="button" popoverTarget="settings" aria-label="Settings">
          <Icon><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.91 1.2V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 7.06 19.4l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0-1.2-2.91H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 7.06l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 2.91-1.2V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 2.91 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0 1.2 2.91H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.1z" /></Icon>
          <span>Settings</span>
        </button>
        <button type="button" className="sync" onClick={onSync} disabled={busy} aria-label="Sync now" title="Sync now">
          <Icon><path d="M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5" /></Icon>
        </button>
        <button type="button" className="primary" onClick={onTopic} disabled={busy} aria-label="New topic">
          <Icon><path d="M12 5v14M5 12h14" /></Icon>
          <span>New topic</span>
        </button>
      </nav>

      <Panel id="view" label="View">
        <Chips
          title="View"
          options={VIEWS}
          value={view}
          onPick={(v) => {
            onView(v as View)
            document.getElementById('view')?.hidePopover()
          }}
        />
      </Panel>
      <Panel id="filter" label="Filter">
        <Chips title="Location" options={{ '': 'All locations', ...LOCATION_LABEL }} value={where} onPick={onWhere} />
        <Chips title="Saved" options={TIMES} value={String(days)} onPick={(v) => onDays(Number(v))} />
      </Panel>
      <Panel id="appearance" label="Appearance">
        <Chips title="Theme" options={THEMES} value={look.theme} onPick={(v) => onLook({ ...look, theme: v as Look['theme'] })} swatch />
        <Chips title="Card size" options={SIZES} value={look.size} onPick={(v) => onLook({ ...look, size: v as Look['size'] })} disabled={!SIZED.includes(view)} />
        {!SIZED.includes(view) && <p className="mute">Card size applies to Board, Queue, Timeline, Sources and Map.</p>}
      </Panel>
      <Panel id="settings" label="Settings" onClose={() => setEdit((n) => n + 1)}>
        <Connect
          key={edit}
          inPanel
          settings={settings}
          busy={busy}
          onConnect={(s) => {
            document.getElementById('settings')?.hidePopover()
            onConnect(s)
          }}
          onDisconnect={onDisconnect}
        />
      </Panel>
    </header>
  )
}
