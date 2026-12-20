# Readwise Boards: architecture proposal

Status: option A (browser only) chosen on 2026-12-19. The first version is built: the topic board (design A). Screen mockups: [design/mockups.html](design/mockups.html).

## Goal

A Kanban board of Readwise Reader documents, grouped into topics. Adding a topic pulls in matching documents you already saved. Self-hosted first, hosted later.

## What the Reader API allows (checked 2026-12-19)

- Each user supplies a token. There is no OAuth.
- Listing: 100 documents per request, 20 requests per minute, `updatedAfter` cannot report deletions, so each sync lists everything and reuses stored vectors.
- Browsers may call it directly: a preflight from an unrelated origin was allowed.
- Updates: location, seen and tags are writable. Writing `tags` replaces the whole set, so read, merge, then write.
- Webhooks need a public endpoint, so local installs poll.

## Options

| | A. Browser only | B. Local server | C. Hosted multi-user |
|---|---|---|---|
| Parts | Static web app, IndexedDB | One process, SQLite, web UI | App, Postgres, job queue, auth |
| Self-host | Serve static files | Run a binary or container | Heavy |
| Host later | Upload the same files | Add auth and encrypted token storage | Done |
| Who holds the token | The user's browser | The server | You |
| Sync | While the tab is open | Background | Background, webhooks |
| Across devices | No | Yes, on the same network | Yes |

**Chosen: A.** It covers self-hosting and hosting with one build, and a hosted copy never stores anyone's token. Its limits: topics stay in one browser (export/import is not built yet), and API keys sit in browser storage, so the app loads no third-party scripts. Pick B if you need background sync or one board across devices.

Keep sync, classification and storage behind plain TypeScript interfaces so B can reuse them.

Stack for A: TypeScript, React, Vite, Dexie (IndexedDB). For B in Rust: axum and SQLite, same React UI.

## Topic matching

1. Text per document: title, summary, site name and Readwise tags. Titles alone are often too vague, especially tweets.
2. Embed each document once with EmbeddingGemma 2 (Apache 2.0, about 200 MB), which runs in the browser. No key, no cost, nothing leaves the machine.
3. A new topic (name plus one sentence) is embedded and compared against every stored vector. A Readwise tag with the same name counts as a match. Thresholds are in `src/match.ts`.
4. Optional, with the user's LLM key: the model confirms the borderline matches and proposes topics from your recent documents. This sends titles and summaries to that provider.

Each document has one primary topic (its column) and can show others as chips. A manual move always wins over the classifier, and teaches it: documents very like ones moved into a topic lean toward it, and ones like those moved out lean away. No model is trained.

## Data

- `document`: Reader fields, text used for matching, vector. Article bodies are not downloaded.
- `topic`: name, description, order
- `choice`: the user's manual moves and rejections per document. Automatic placement is computed from the vectors, not stored.

## Screens and flows

1. **Connect.** Paste token, validate, choose locations to sync (Inbox, Later, Shortlist, Archive, Feed), then review suggested topics and accept, rename or drop them.
2. **Board.** One column per topic plus Unfiled. Cards show source, title, summary, reading time. Actions: click the card to open it in Reader, archive, move, sort a column. Filter by location and date.
3. **New topic.** Name it and describe it, preview ranked matches from your library, untick the wrong ones, create the column.

## Design options (A chosen)

The screens above describe option A. All three share Connect, sync and matching. See [design/mockups.html](design/mockups.html).

| Option | Layout | New topic | Best for |
|---|---|---|---|
| A. Topic board | One column per topic | Preview matches, create column | Scanning |
| B. Reading desk | Topic list, article list, reading pane | Type a name, keep or skip suggestions | Reading, many topics |
| C. Learning tracks | Topic tiles, then To read / Reading / Done | Say what you want to learn, get an ordered track | Studying a subject |

C also needs a read status per document, seeded from Reader's `reading_progress`. B needs article text (`html_content`) for its reading pane.

## Not in the first version

Highlights, accounts, webhooks, full-text search, mobile layout.
