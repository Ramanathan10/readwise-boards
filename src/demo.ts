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
  ['later', 'Sample Blog', 'Prompting an agent like a colleague', 'Clear goals and examples get better work from a language model.', ['AI']],
  ['new', 'Sample Newsletter', 'Small models that run on your laptop', 'What on-device language models can do without a server.', ['AI']],
  ['later', 'Sample Forum', 'Reviewing code an AI wrote', 'What to check before you merge a pull request from a coding assistant.', ['AI']],
  ['archive', 'Sample Weekly', 'How embeddings find related articles', 'Turning text into vectors so a computer can compare meaning.', ['AI']],
  ['later', 'Sample News', 'Voice assistants get a second try', 'New speech models make talking to software less painful.', ['AI']],
  ['new', 'Sample Times', 'Subscriptions are getting tired', 'Why customers cancel and what keeps revenue steady.', ['Business']],
  ['later', 'Sample Weekly', 'The one person company', 'Founders who run a profitable product without hiring.', ['Business']],
  ['archive', 'Sample Newsletter', 'What investors ask at seed stage', 'Markets, margins and the path to the first paying customers.', ['Business']],
  ['later', 'Sample Blog', 'Browsers can do more than you think', 'Storage, GPU access and offline support in modern web apps.', ['Technology']],
  ['new', 'Sample News', 'Batteries that charge in minutes', 'Progress and limits of new battery chemistry for devices.', ['Technology']],
  ['later', 'Sample Forum', 'Own your data with local-first apps', 'Software that keeps your files on your device and still syncs.', ['Technology']],
  ['archive', 'Sample Times', 'Wi-Fi at home, explained', 'Router placement and channels for a faster home network.', ['Technology']],
  ['later', 'Sample Kitchen', 'Bread without a mixer', 'A slow overnight dough for a crisp crust.', []],
  ['new', 'Sample Kitchen', 'Knife skills for weeknights', 'Cut onions and vegetables faster and more safely.', []],
  ['later', 'Sample Kitchen', 'Crispy dosa at home', 'Fermenting rice and lentil batter in a cold climate.', []],
  ['later', 'Sample Garden', 'Herbs on a windowsill', 'Keeping basil and mint alive indoors through winter.', []],
  ['archive', 'Sample Garden', 'Composting in a small yard', 'Turn kitchen scraps into soil without the smell.', []],
  ['new', 'Sample Blog', 'Walking as a thinking tool', 'A daily walk helps untangle hard problems.', []],
  ['later', 'Sample Weekly', 'Sleep and a steady routine', 'Fixed wake times do more than gadgets.', []],
  ['later', 'Sample Newsletter', 'Reading less, remembering more', 'Keep fewer saved articles and finish the ones you keep.', []],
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
