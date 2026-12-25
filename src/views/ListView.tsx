import { useState } from 'react'
import { ago, shortSite } from '../appearance'
import { SiteIcon } from '../SiteIcon'
import { minutes, safeLink, type Placed } from './model'
import { Empty, type ViewProps } from './shared'

const PAGE = 100
const HEADS = { title: 'Title', source: 'Source', topic: 'Topic', read: 'Read', saved: 'Saved' } as const
type Key = keyof typeof HEADS

export function ListView({ placed, columns, now, onArchive, onMove }: ViewProps) {
  const [sort, setSort] = useState<{ key: Key; up: boolean }>({ key: 'saved', up: false })
  const [limit, setLimit] = useState(PAGE)
  const value = ({ doc, primary }: Placed) => ({
    title: (doc.title ?? '').toLowerCase(),
    source: shortSite(doc.site_name).toLowerCase(),
    topic: columns.find((c) => c.id === primary)?.name.toLowerCase() ?? '',
    read: minutes(doc) ?? Infinity,
    saved: Date.parse(doc.saved_at),
  })[sort.key]
  const rows = [...placed].sort((a, b) => {
    const x = value(a)
    const y = value(b)
    return (x < y ? -1 : x > y ? 1 : 0) * (sort.up ? 1 : -1)
  })
  if (!rows.length) return <Empty>Nothing matches the filter.</Empty>

  return (
    <div className="view">
      <table>
        <thead>
          <tr>
            {(Object.keys(HEADS) as Key[]).map((key) => (
              <th key={key} className={key} aria-sort={sort.key === key ? (sort.up ? 'ascending' : 'descending') : undefined}>
                <button type="button" onClick={() => setSort({ key, up: sort.key === key ? !sort.up : key !== 'saved' })}>
                  {HEADS[key]}{sort.key === key && (sort.up ? ' ↑' : ' ↓')}
                </button>
              </th>
            ))}
            <th className="act"><span className="sr">Archive</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map(({ doc, primary }) => (
            <tr key={doc.id}>
              <td className="title">{safeLink(doc) ? <a href={safeLink(doc)} target="_blank" rel="noreferrer">{doc.title ?? 'Untitled'}</a> : doc.title ?? 'Untitled'}</td>
              <td className="source mute"><SiteIcon source={doc.source_url} />{shortSite(doc.site_name)}</td>
              <td className="topic">
                <select value={primary} onChange={(e) => onMove(doc.id, primary, e.target.value)} aria-label={`Move ${doc.title}`}>
                  {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </td>
              <td className="read mute">{minutes(doc) === null ? '' : `${minutes(doc)} min`}</td>
              <td className="saved mute">{ago(doc.saved_at, now)}</td>
              <td className="act">{doc.location !== 'archive' && <button type="button" className="text" onClick={() => onArchive(doc)} aria-label={`Archive ${doc.title}`}>Archive</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)}>Show more</button>}
    </div>
  )
}
