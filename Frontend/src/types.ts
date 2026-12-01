export type Topic =
  | 'Technology'
  | 'Sports'
  | 'Politics'
  | 'Entertainment'
  | 'Science'
  | 'World'
  | 'Business'

export type FeedReason = 'forYou' | 'dontMiss'

/* Dutch or foreign news, from the story's "Domestic" / "International" tag. Shown as an icon, not a tag pill. */
export type NewsScope = 'domestic' | 'international'

/* What Ask Nova needs for a post. The backend reads the story's linked articles itself. */
export type NovaStory = {
  storyId: string
  /** Publisher names by article URL, to label the sources Nova cites. */
  sourceLabels: Record<string, string>
}

/*
 * One post in the feed, built from a story (see utils/stories.ts). Stories don't
 * always have a summary for "why it matters", and not every story has an image,
 * so those are optional and the post shows a fallback instead.
 */
export type Article = {
  id: string
  /** Missing when the story has no linked articles for Nova to read. */
  novaStory?: NovaStory
  publisher: { name: string; initials: string; verified: boolean }
  author?: string
  publishedAt: Date // shown as "2h ago" in the display language
  topic?: Topic
  /** Tag names from the story, most relevant first. Shown as pills above the post. */
  tags?: string[]
  scope?: NewsScope
  location?: string // "Eindhoven"
  feedReason: FeedReason
  /** Set when the whole post (story text and description) is shown translated into this language. */
  translatedInto?: 'en' | 'nl'
  image?: { src: string; alt: string }
  title: string
  summary: string
  /** The story's context, one string per paragraph. Adds a "Context" part. */
  context?: string[]
  /**
   * The story's summary from the database (translated when the user translated
   * the story), one string per paragraph. Shown on the "Why it matters" part;
   * without it, that part shows a placeholder.
   */
  whySummary?: string[]
  why?: {
    heading: string
    points: { keyword: string; text: string }[]
    background: string
  }
  /** Without an uncertainty, the post says Nova hasn't compared sources yet. */
  aiNote: { sourceCount: number; uncertainty?: string }
  readMore: {
    url: string
    readMinutes?: number
    /** How many other articles the story groups besides the lead one (listed on the "Read more" part). */
    otherSources: number
  }
}

/* One of the other articles grouped into a story, linked from the "Read more" part. */
export type Coverage = {
  id: string
  title: string
  url: string
  publisher: string
  publishedAt?: Date
}
