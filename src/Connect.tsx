import { useState } from 'react'
import { DEMO, type Settings } from './settings'
import { LOCATION_LABEL, type Location } from './types'

interface Props {
  settings: Settings | null
  busy: boolean
  onConnect: (s: Settings) => void
  onBack?: () => void
  onDisconnect: () => void
  /** Shown inside the board's settings panel rather than as the first-run screen. */
  inPanel?: boolean
}

export function Connect({ settings, busy, onConnect, onBack, onDisconnect, inPanel }: Props) {
  const [token, setToken] = useState(settings?.token ?? '')
  const [llmKey, setLlmKey] = useState(settings?.llmKey ?? '')
  const [locations, setLocations] = useState<Location[]>(settings?.locations ?? ['new', 'later', 'shortlist', 'archive'])

  return (
    <form
      className={inPanel ? 'settings' : 'panel'}
      onSubmit={(e) => {
        e.preventDefault()
        onConnect({ token: token.trim(), llmKey: llmKey.trim(), locations })
      }}
    >
      {!inPanel && <h1>Connect Readwise</h1>}
      <p className="mute">Your token and articles are stored only in this browser.</p>
      <label className="field">
        Access token
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} required={!DEMO} autoComplete="off" />
        <a href="https://readwise.io/access_token" target="_blank" rel="noreferrer">Get your token</a>
      </label>
      <fieldset>
        <legend>What to sync</legend>
        {(Object.keys(LOCATION_LABEL) as Location[]).map((l) => (
          <label key={l}>
            <input
              type="checkbox"
              checked={locations.includes(l)}
              onChange={(e) => setLocations(e.target.checked ? [...locations, l] : locations.filter((x) => x !== l))}
            />{' '}
            {LOCATION_LABEL[l]}
          </label>
        ))}
      </fieldset>
      <label className="field">
        Anthropic API key (optional)
        <input type="password" value={llmKey} onChange={(e) => setLlmKey(e.target.value)} autoComplete="off" />
        <span className="mute">
          Lets Claude suggest topics and check matches. When you use those buttons, titles and summaries go to Anthropic
          and are billed to your key.
        </span>
      </label>
      <div className="tools">
        <button className="primary" disabled={busy || !locations.length}>{settings ? 'Save and sync' : 'Sync library'}</button>
        {onBack && <button type="button" onClick={onBack}>Back</button>}
        {settings && <button type="button" onClick={onDisconnect}>Delete local data</button>}
      </div>
    </form>
  )
}
