import { SIZES, THEMES, type Look } from './appearance'

export function Appearance({ look, onChange }: { look: Look; onChange: (l: Look) => void }) {
  const group = <K extends keyof Look>(key: K, title: string, options: Record<string, string>) => (
    <div role="group" aria-label={title}>
      <div className="cap">{title}</div>
      <div className="seg">
        {Object.entries(options).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={look[key] === value} onClick={() => onChange({ ...look, [key]: value })}>
            {key === 'theme' && <span className="dot" data-swatch={value} />}
            {label}
          </button>
        ))}
      </div>
    </div>
  )
  return (
    <>
      <button type="button" popoverTarget="appearance">Aa Appearance</button>
      <div id="appearance" className="pop" popover="auto">
        {group('theme', 'Theme', THEMES)}
        {group('size', 'Card size', SIZES)}
      </div>
    </>
  )
}
