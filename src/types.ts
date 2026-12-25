export type Location = 'new' | 'later' | 'shortlist' | 'archive' | 'feed'

export const LOCATION_LABEL: Record<Location, string> = { new: 'Inbox', later: 'Later', shortlist: 'Shortlist', archive: 'Archive', feed: 'Feed' }

/** A Reader document as the list endpoint returns it. */
export interface ReaderDoc {
  id: string
  url: string
  /** The page it was saved from. url points at Reader. */
  source_url?: string | null
  title: string | null
  summary: string | null
  site_name: string | null
  category: string
  location: string
  tags: Record<string, { name: string }> | null
  reading_time: string | null
  word_count?: number | null
  published_date?: string | number | null
  parent_id: string | null
  saved_at: string
  updated_at: string
}

export interface Doc extends ReaderDoc {
  vector?: number[]
  /** Text the vector was made from, so unchanged documents are not embedded again. */
  embedded?: string
}

export interface Topic {
  id: string
  name: string
  description: string
  order: number
}

/** The user's manual decisions about one document. Kept apart so a sync cannot lose them. */
export interface Choice {
  docId: string
  /** Column the user put it in. '' means Unfiled. undefined leaves it to the matcher. */
  pin?: string
  not: string[]
}

export type Embed = (texts: string[]) => Promise<number[][]>
