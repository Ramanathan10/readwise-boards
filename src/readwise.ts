import type { Location, ReaderDoc } from './types'

export interface Reader {
  check(): Promise<boolean>
  list(query: { location?: Location; updatedAfter?: string }): Promise<ReaderDoc[]>
  archive(id: string): Promise<void>
}

const API = 'https://readwise.io/api'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function readwise(
  token: string,
  fetcher: typeof fetch = (...a) => fetch(...a),
  wait: (ms: number) => Promise<unknown> = sleep,
): Reader {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      const res = await fetcher(API + path, {
        ...init,
        headers: { Authorization: `Token ${token}`, 'Content-Type': 'application/json' },
      })
      if (res.status !== 429 || attempt === 5) return res
      // Browsers hide Retry-After unless the server exposes it, so assume a full window.
      await wait(Number(res.headers.get('Retry-After') || 60) * 1000)
    }
  }
  const ok = (res: Response) => {
    if (!res.ok) throw new Error(res.status === 401 ? 'Readwise rejected the token.' : `Readwise returned ${res.status}.`)
    return res
  }
  return {
    async check() {
      const res = await call('/v2/auth/')
      if (res.status === 401 || res.status === 403) return false
      ok(res)
      return true
    },
    async list({ location, updatedAfter }) {
      const all: ReaderDoc[] = []
      let cursor: string | null = null
      do {
        const q = new URLSearchParams()
        if (location) q.set('location', location)
        if (updatedAfter) q.set('updatedAfter', updatedAfter)
        if (cursor) q.set('pageCursor', cursor)
        const page = await (ok(await call(`/v3/list/?${q}`))).json()
        all.push(...page.results)
        cursor = page.nextPageCursor ?? null
      } while (cursor)
      return all
    },
    async archive(id) {
      ok(await call(`/v3/update/${encodeURIComponent(id)}/`, { method: 'PATCH', body: JSON.stringify({ location: 'archive' }) }))
    },
  }
}
