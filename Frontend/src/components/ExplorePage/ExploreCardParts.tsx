import { useContext } from 'react'
import { Layers } from 'lucide-react'
import { tagIcon, tagLabel } from '../../data/tags'
import { useStrings } from '../../hooks/useStrings'
import { timeAgo } from '../../utils/articles'
import type { ExploreItem } from '../../utils/explore'
import { OpenStoryContext } from './OpenStoryContext'
import styles from './ExploreCardParts.module.css'

/*
 * The headline, as a button that opens the story inside the app (the source
 * is linked from the post's "Read more"). Its ::after covers the whole card,
 * so the card is one click target while the button's name stays just the headline.
 */
export function CardLink({ item }: { item: ExploreItem }) {
  const openStory = useContext(OpenStoryContext)
  return (
    <button
      type="button"
      className={styles.link}
      data-story-card={item.id}
      aria-haspopup="dialog"
      onClick={(event) =>
        openStory(
          item.id,
          event.currentTarget.closest('article') ?? event.currentTarget,
        )
      }
    >
      {item.title}
    </button>
  )
}

/*
 * The story's tags as small round chips showing only their icon (the same
 * icons as the sidebar and feed posts). The name is the hover tooltip and is
 * read out by screen readers. A list, so they also hear how many there are.
 */
export function CardTags({ item }: { item: ExploreItem }) {
  const { t } = useStrings()
  if (!item.tags.length) return null
  return (
    <ul className={styles.tags} aria-label={t.post.tags}>
      {item.tags.map((tag) => {
        const Icon = tagIcon(tag)
        const name = tagLabel(tag, t)
        return (
          <li key={tag} className={styles.tag} title={name}>
            <Icon size={13} aria-hidden="true" />
            <span className="sr-only">{name}</span>
          </li>
        )
      })}
    </ul>
  )
}

/*
 * "NOS · 2h ago". When the story groups more articles, a small "+3" badge
 * follows the publisher (like the "+3" circle on a post's avatar), so stories
 * with more sources stand out in the grid.
 */
export function CardMeta({ item }: { item: ExploreItem }) {
  const { t } = useStrings()
  const others = item.article.readMore.otherSources
  return (
    <p className={styles.meta}>
      <span className={styles.publisher}>{item.publisher}</span>
      {others > 0 && (
        <>
          {' '}
          <span
            className={styles.sources}
            title={t.post.readMore.alsoCovered(others)}
          >
            <Layers size={12} aria-hidden="true" />
            <span aria-hidden="true">+{Math.min(others, 99)}</span>
            <span className="sr-only">
              {t.post.readMore.alsoCovered(others)}
            </span>
          </span>
        </>
      )}
      {' · '}
      <time dateTime={item.publishedAt.toISOString()}>
        {timeAgo(item.publishedAt, t)}
      </time>
    </p>
  )
}
