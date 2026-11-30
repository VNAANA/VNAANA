import { useEffect, useRef, useState } from 'react'
import type { FocusEvent } from 'react'
import { BadgeCheck, Ellipsis, EyeOff, Languages, MapPin } from 'lucide-react'
import { tagIcon, tagLabel } from '../../data/tags'
import { TOPIC_ICONS } from '../../data/topics'
import { usePersonalised, useSignedIn } from '../../hooks/useSignedIn'
import { useStrings } from '../../hooks/useStrings'
import { timeAgo } from '../../utils/articles'
import { ScopeIcon } from '../ScopeIcon/ScopeIcon'
import { usePost } from './PostContext'
import styles from './PostHeader.module.css'

/* The post's top bar and the small pieces it is made of (who, when, what, where). */

/*
 * The lead publisher's initials. When the story groups other articles, a
 * second circle peeks out behind it with how many ("+3"); the "Read more"
 * part lists them.
 */
function PublisherAvatar() {
  const { article } = usePost()
  const { t } = useStrings()
  const others = article.readMore.otherSources
  if (others === 0) {
    return (
      <span className={styles.avatar} aria-hidden="true">
        {article.publisher.initials}
      </span>
    )
  }
  return (
    <span
      className={styles.avatarStack}
      role="img"
      aria-label={t.post.readMore.alsoCovered(others)}
    >
      <span className={styles.avatar} aria-hidden="true">
        {article.publisher.initials}
      </span>
      <span className={styles.avatarCount} aria-hidden="true">
        +{Math.min(others, 99)}
      </span>
    </span>
  )
}

function PublisherName() {
  const { article } = usePost()
  const { t } = useStrings()
  return (
    <span className={styles.publisher}>
      {article.publisher.name}
      {article.publisher.verified && (
        <span
          className={styles.verified}
          role="img"
          aria-label={t.post.verifiedPublisher}
        >
          <BadgeCheck size={16} aria-hidden="true" />
        </span>
      )}
    </span>
  )
}

/* Avatar + publisher + "By author · time" in one compact block. */
function Byline() {
  const { article } = usePost()
  const { t } = useStrings()
  return (
    <div className={styles.byline}>
      <PublisherAvatar />
      <div className={styles.who}>
        <PublisherName />
        <span className={styles.meta}>
          {article.author && t.post.byAuthor(article.author)}
          {timeAgo(article.publishedAt, t)}
        </span>
      </div>
    </div>
  )
}

function TopicPill() {
  const { article } = usePost()
  const { t } = useStrings()
  if (!article.topic) return null
  const Icon = TOPIC_ICONS[article.topic]
  return (
    <span className={styles.pill}>
      <Icon size={14} aria-hidden="true" />
      {t.topics[article.topic]}
    </span>
  )
}

/* The story's tags, with the same icons and names as the sidebar. */
function TagPills() {
  const { article } = usePost()
  const { t } = useStrings()
  if (!article.tags?.length) return null
  return (
    <ul className={styles.tagList} aria-label={t.post.tags}>
      {article.tags.map((name) => {
        const Icon = tagIcon(name)
        return (
          <li key={name} className={styles.pill}>
            <Icon size={14} aria-hidden="true" />
            {tagLabel(name, t)}
          </li>
        )
      })}
    </ul>
  )
}

function LocationPill() {
  const { article } = usePost()
  const { t } = useStrings()
  if (!article.location) return null
  return (
    <span className={styles.pill}>
      <MapPin size={14} aria-hidden="true" />
      <span className="sr-only">{t.post.location}</span>
      {article.location}
    </span>
  )
}

/*
 * "⋯" button with a small menu of post options.
 * Esc, clicking outside or tabbing away closes it.
 */
function MoreMenu() {
  const { article, actions, translation } = usePost()
  const { t } = useStrings()
  // "Not interested" is a For You signal, so only with personalisation consent.
  const personalised = usePersonalised()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const firstItemRef = useRef<HTMLButtonElement>(null)
  const menuId = `${article.id}-menu`

  useEffect(() => {
    if (!open) return
    firstItemRef.current?.focus()

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Close when keyboard focus leaves the menu
  const onBlur = (event: FocusEvent) => {
    if (!rootRef.current?.contains(event.relatedTarget as Node)) setOpen(false)
  }

  // Nothing to offer: no ⋯ button at all.
  if (!translation.canTranslate && !personalised) return null

  return (
    <div ref={rootRef} className={styles.menuRoot} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.iconButton}
        aria-label={t.post.moreOptions}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <Ellipsis size={20} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t.post.postOptions}
          className={styles.menu}
        >
          {/* Only while the post isn't shown in the display language yet. */}
          {translation.canTranslate && (
            <button
              ref={firstItemRef}
              type="button"
              role="menuitem"
              className={styles.menuItem}
              // Not `disabled`: the menu focuses its first item when it opens.
              aria-disabled={translation.status === 'loading' || undefined}
              onClick={() => {
                setOpen(false)
                buttonRef.current?.focus()
                void translation.translate()
              }}
            >
              <Languages size={18} aria-hidden="true" />
              <span>
                <span className={styles.menuItemTitle}>
                  {translation.status === 'loading'
                    ? t.post.translating
                    : t.post.translate}
                </span>
                <span className={styles.menuItemHint}>
                  {t.post.translateHint}
                </span>
              </span>
            </button>
          )}
          {personalised && (
            <button
              ref={translation.canTranslate ? undefined : firstItemRef}
              type="button"
              role="menuitem"
              className={styles.menuItem}
              onClick={() => {
                setOpen(false)
                actions.hide()
              }}
            >
              <EyeOff size={18} aria-hidden="true" />
              <span>
                <span className={styles.menuItemTitle}>
                  {t.post.notInterested}
                </span>
                <span className={styles.menuItemHint}>
                  {t.post.notInterestedHint}
                </span>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/*
 * The top bar: byline, then the label pills (topic, tags, location), then the
 * domestic / international icon and the ⋯ menu in the top-right corner.
 */
export function PostHeader() {
  const { article } = usePost()
  // Both options ("Translate" and "Not interested") need an account, so signed out there is no ⋯ menu.
  const signedIn = useSignedIn()
  return (
    <header className={styles.header}>
      <div className={styles.headerByline}>
        <Byline />
      </div>
      <div className={styles.labels}>
        <TopicPill />
        <TagPills />
        <LocationPill />
      </div>
      <div className={styles.headerMenu}>
        <ScopeIcon scope={article.scope} />
        {signedIn && <MoreMenu />}
      </div>
    </header>
  )
}
