import { createContext, useContext } from 'react'
import type { Carousel } from '../../hooks/useCarousel'
import type { useCoverage } from '../../hooks/useCoverage'
import type { NovaChat } from '../../hooks/useNovaChat'
import type { Article } from '../../types'
import type { PostActions } from './usePostActions'
import type { PostTranslation } from './usePostTranslation'

/*
 * Everything the pieces of a post need: the article, the shared carousel state,
 * the reaction handlers, Translate and the Ask Nova conversation. FeedPost
 * provides it; the pieces read it with usePost().
 */
export type PostContextValue = {
  /** The post as shown: the translated version once Translate has finished. */
  article: Article
  carousel: Carousel
  coverage: ReturnType<typeof useCoverage>
  actions: PostActions
  translation: PostTranslation
  chat: NovaChat
  /** Goes up by one each time an Ask Nova button asks for the chat input to be focused. */
  composerFocusRequest: number
  titleId: string
  partIds: string[]
  /** Labels of this article's parts, in carousel order. */
  partLabels: string[]
}

export const PostContext = createContext<PostContextValue | null>(null)

export function usePost() {
  const context = useContext(PostContext)
  if (!context) throw new Error('usePost must be used inside <FeedPost>')
  return context
}

/* The part names are in the post strings (t.post.parts). */
export type PartKey = 'whatHappened' | 'why' | 'context' | 'readMore'

/*
 * The parts of a post's carousel, in order. "Context" only appears when the
 * story has context text. "Read more" (with the Ask Nova chat) is always last.
 */
export function getParts(article: Article): PartKey[] {
  return article.context?.length
    ? ['whatHappened', 'why', 'context', 'readMore']
    : ['whatHappened', 'why', 'readMore']
}
