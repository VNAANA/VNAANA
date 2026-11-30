import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Info, Layers } from 'lucide-react'
import { useCoverage } from '../../../hooks/useCoverage'
import { useStrings } from '../../../hooks/useStrings'
import { NovaChatLog, NovaComposer } from '../NovaChat'
import { usePost } from '../PostContext'
import styles from './Parts.module.css'

/* The parts of a post. FeedPost puts these inside a carousel. */

/* The article's image; without one, or when it fails to load, the publisher on a plain panel. */
function ArticleImage({ className = '' }: { className?: string }) {
  const { article } = usePost()
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!article.image || failedSrc === article.image.src) {
    return (
      <div
        className={`${styles.imageFallback} ${className}`}
        aria-hidden="true"
      >
        <span className={styles.imageFallbackName}>
          {article.publisher.name}
        </span>
      </div>
    )
  }
  return (
    <img
      className={`${styles.image} ${className}`}
      src={article.image.src}
      alt={article.image.alt}
      width={1200}
      height={800}
      draggable={false}
      onError={() => setFailedSrc(article.image!.src)}
    />
  )
}

/* Part 1: headline and summary, then the image. They swipe away as one. */
export function WhatHappenedPart() {
  const { article, titleId } = usePost()
  return (
    <div className={styles.whatHappened}>
      <div className={styles.leadText}>
        <h2 id={titleId} className={styles.headline}>
          {article.title}
        </h2>
        <p className={styles.summary}>{article.summary}</p>
      </div>
      <ArticleImage className={styles.leadImage} />
    </div>
  )
}

export function WhyPart() {
  const { article } = usePost()
  const { t } = useStrings()
  const { why, whySummary, aiNote } = article
  const uncertainty = aiNote.uncertainty ?? t.post.why.notCompared

  // No structured analysis, but the story has a summary (or its translation): show it.
  if (!why && whySummary) {
    return (
      <div className={styles.part}>
        <p className={styles.eyebrow}>{t.post.parts.why}</p>
        <div className={styles.articleBody}>
          {whySummary.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
        <p className={styles.aiNote}>
          <Info size={16} aria-hidden="true" />
          <span>
            {t.post.why.aiSummary(aiNote.sourceCount)} · {uncertainty}
          </span>
        </p>
      </div>
    )
  }

  // Nothing from Nova yet: point to where the reader can find the article itself.
  if (!why) {
    return (
      <div className={styles.part}>
        <p className={styles.eyebrow}>{t.post.parts.why}</p>
        <h3 className={styles.heading}>{t.post.why.notExplained}</h3>
        <p className={styles.background}>
          {article.context
            ? t.post.why.readNextSlide
            : t.post.why.readOnPublisher(article.publisher.name)}
        </p>
        <p className={styles.aiNote}>
          <Info size={16} aria-hidden="true" />
          <span>{uncertainty}</span>
        </p>
      </div>
    )
  }

  return (
    <div className={styles.part}>
      <p className={styles.eyebrow}>{t.post.parts.why}</p>
      <h3 className={styles.heading}>{why.heading}</h3>
      <ol className={styles.points}>
        {why.points.map((point, i) => (
          <li key={point.keyword} className={styles.point}>
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <p>
              <strong>{point.keyword}.</strong> {point.text}
            </p>
          </li>
        ))}
      </ol>
      <p className={styles.background}>
        <strong>{t.post.why.background}</strong> {why.background}
      </p>
      <p className={styles.aiNote}>
        <Info size={16} aria-hidden="true" />
        <span>
          {t.post.why.aiSummary(aiNote.sourceCount)} · {uncertainty}
        </span>
      </p>
    </div>
  )
}

/* Only for stories with context text: the story's background, scrollable. */
export function ContextPart() {
  const { article } = usePost()
  const { t } = useStrings()
  const { readMinutes } = article.readMore
  return (
    <div className={styles.part}>
      <p className={styles.eyebrow}>{t.post.parts.context}</p>
      <h3 className={styles.heading}>{article.title}</h3>
      <p className={styles.articleMeta}>
        {article.publisher.name}
        {article.author && ` · ${article.author}`}
        {readMinutes && ` · ${t.post.readMore.minRead(readMinutes)}`}
      </p>
      <div className={styles.articleBody}>
        {article.context?.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </div>
  )
}

/*
 * The other articles the story groups besides the lead one: a count, then a
 * link to each. Fetched once the reader moves past part 1, so the feed itself
 * doesn't ask for every post's articles.
 */
function MoreCoverage() {
  const { article, carousel } = usePost()
  const { t } = useStrings()
  const { otherSources, url } = article.readMore
  const coverage = useCoverage(
    article.id,
    url,
    otherSources,
    carousel.index > 0,
  )
  if (otherSources === 0) return null
  // The count from the story card, until the list itself is known.
  const count =
    coverage.status === 'loaded' ? coverage.items.length : otherSources
  if (count === 0) return null

  return (
    <section
      className={styles.coverage}
      aria-labelledby={`${article.id}-coverage`}
    >
      <h3 id={`${article.id}-coverage`} className={styles.subhead}>
        <Layers size={16} aria-hidden="true" />
        {t.post.readMore.alsoCovered(count)}
      </h3>
      {coverage.status === 'loaded' ? (
        <ul className={styles.coverageList}>
          {coverage.items.map((item) => (
            <li key={item.id}>
              <a
                className={styles.coverageLink}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>
                  <span className={styles.coveragePublisher}>
                    {item.publisher}
                  </span>
                  <span className={styles.coverageTitle}>{item.title}</span>
                </span>
                <ExternalLink size={15} aria-hidden="true" />
                <span className="sr-only">{t.common.opensInNewTab}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : coverage.status === 'failed' ? (
        <p className={styles.coverageNote} role="status">
          {t.post.readMore.coverageFailed}{' '}
          <button
            type="button"
            className={styles.coverageRetry}
            onClick={coverage.retry}
          >
            {t.post.readMore.retry}
          </button>
        </p>
      ) : (
        <p className={styles.coverageNote} role="status">
          {t.post.readMore.coverageLoading}
        </p>
      )}
    </section>
  )
}

/* Last part: the original source, the story's other articles, and the Ask Nova chat. */
export function ReadMorePart() {
  const { article, actions, chat } = usePost()
  const { t } = useStrings()
  const { readMore } = article
  const scrollRef = useRef<HTMLDivElement>(null)

  // Keep the newest chat message in view
  useEffect(() => {
    const area = scrollRef.current
    if (area && chat.messages.length > 0)
      area.scrollTo({ top: area.scrollHeight, behavior: 'smooth' })
  }, [chat.messages.length, chat.pending])

  return (
    <div className={`${styles.part} ${styles.readMore}`}>
      {/* Everything above the chat input scrolls; the input stays pinned at the bottom */}
      <div ref={scrollRef} className={styles.readMoreScroll}>
        <a
          className={styles.sourceCard}
          href={readMore.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={actions.markOpened}
        >
          <span className={styles.sourceLabel}>
            {t.post.readMore.fullStoryOn(article.publisher.name)}
          </span>
          <span className={styles.sourceTitle}>{article.title}</span>
          <span className={styles.sourceMeta}>
            {readMore.readMinutes
              ? t.post.readMore.minRead(readMore.readMinutes)
              : t.post.readMore.readArticle}
            <ExternalLink size={15} aria-hidden="true" />
            <span className="sr-only">{t.common.opensInNewTab}</span>
          </span>
        </a>

        <MoreCoverage />

        <h3 className={styles.subhead}>{t.post.readMore.stillCurious}</h3>
        <NovaChatLog />
      </div>
      <NovaComposer />
    </div>
  )
}
