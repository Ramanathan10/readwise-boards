import type { Reader } from './readwise'
import type { Location, ReaderDoc } from './types'

/** Made-up library used by ?demo. Nothing here touches Readwise. */
const rows: [Location, string, string, string, string[]][] = [
  ['later', 'X (formerly Twitter)', 'Four breadth reads to check before Monday, all in one…', 'Four breadth reads to check before Monday, all in one screen.', []],
  ['later', 'Sample Blog', 'Planning work for coding agents', 'How to split a programming task so an AI agent can finish it.', ['AI']],
  ['new', 'Sample Newsletter', 'What an AI agent should remember', 'Short notes beat long transcripts for language model memory.', ['AI']],
  ['archive', 'Sample Blog', 'End-to-end tests that stay green', 'Cutting flaky browser tests in a small software team.', []],
  ['later', 'Sample Forum', 'Let the agent run your test suite', 'A loop where a coding assistant runs unit tests, fixes failures and re-runs.', ['AI']],
  ['later', 'Sample Weekly', 'Designing for offline first', 'Sync rules for mobile software that survive bad networks.', []],
  ['new', 'Sample News', 'Glasses as the next screen', 'Where wearable augmented reality displays still fall short.', ['Technology']],
  ['archive', 'Sample Weekly', 'Pricing by the finished task', 'Why cost per token misleads business buyers of AI.', ['Business']],
  ['archive', 'Sample Times', 'How small firms raise prices', 'A guide to revenue, margins and keeping customers.', ['Business']],
  ['later', 'Sample Kitchen', 'A better weeknight dal', 'Lentils, tempering spices and a pressure cooker.', []],
  ['new', 'Sample Garden', 'Pruning tomatoes', 'Remove side shoots for bigger fruit and fewer diseases.', []],
  ['later', 'Sample News', 'The new phone chips', 'Faster processors and longer battery life in this year’s devices.', ['Technology']],
]

export function demoReader(): Reader {
  const docs: ReaderDoc[] = rows.map(([location, site_name, title, summary, tags], i) => ({
    id: `demo-${i}`,
    url: 'https://read.readwise.io/',
    title,
    summary,
    site_name,
    category: 'article',
    location,
    tags: Object.fromEntries(tags.map((t) => [t.toLowerCase(), { name: t }])),
    reading_time: `${3 + (i % 7)} mins`,
    parent_id: null,
    word_count: (3 + (i % 7)) * 240,
    published_date: new Date(Date.now() - (i + 8) * 86_400_000).toISOString().slice(0, 10),
    saved_at: new Date(Date.now() - i * 86_400_000).toISOString(),
    updated_at: new Date(Date.now() - i * 86_400_000).toISOString(),
  }))
  return {
    check: async () => true,
    list: async ({ location }) => docs.filter((d) => !location || d.location === location),
    archive: async (id) => {
      const d = docs.find((x) => x.id === id)
      if (d) Object.assign(d, { location: 'archive', updated_at: new Date().toISOString() })
    },
  }
}
