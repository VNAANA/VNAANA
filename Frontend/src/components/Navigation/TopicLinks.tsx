import { tagIcon, tagLabel } from '../../data/tags'
import { useStrings } from '../../hooks/useStrings'
import { useTags } from '../../hooks/useTags'
import { exploreTagHash } from '../../utils/explore'
import { Skeleton } from '../Skeleton/Skeleton'
import styles from './Navigation.module.css'

const SKELETON_ROWS = 6

/*
 * The topic list shown in the desktop sidebar and the mobile Topics sheet.
 * The tags come from the database, in name order. Each one opens Explore
 * filtered by that tag.
 */
export function TopicLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useStrings()
  const { status, tags, retry } = useTags()

  if (status === 'loading') {
    return (
      <ul className={styles.topicsList} aria-busy="true">
        <li className="sr-only" role="status">
          {t.topicPrefs.tagsLoading}
        </li>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <li key={index} className={styles.topicRow} aria-hidden="true">
            <Skeleton width={30} height={30} />
            <Skeleton width="60%" height={12} />
          </li>
        ))}
      </ul>
    )
  }

  if (status === 'error') {
    return (
      <div className={styles.topicsError} role="alert">
        <p>{t.topicPrefs.tagsFailed}</p>
        <button type="button" className={styles.editLink} onClick={retry}>
          {t.topicPrefs.retry}
        </button>
      </div>
    )
  }

  return (
    <ul className={styles.topicsList}>
      {tags.map((tag) => {
        const Icon = tagIcon(tag.name)
        return (
          <li key={tag.id}>
            <a
              href={exploreTagHash(tag.id)}
              className={styles.topicRow}
              onClick={onNavigate}
            >
              <span className={styles.topicIcon} aria-hidden="true">
                <Icon size={16} />
              </span>
              <span className={styles.topicName}>{tagLabel(tag.name, t)}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
