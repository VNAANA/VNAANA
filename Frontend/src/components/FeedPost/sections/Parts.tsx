import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { RefObject } from 'react'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  Layers,
} from 'lucide-react'
import { useStrings } from '../../../hooks/useStrings'
import {
  attributedSummary,
  paragraphPublishers,
  publisherAccent,
  summaryHeading,
  uniqueLinkedPublishers,
} from '../../../utils/summaryAttribution'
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

// A headline this many lines long (at its normal size) drops to the smaller size.
const LONG_HEADLINE_LINES = 4

/*
 * Marks the headline data-long when, at its normal size, it wraps to
 * LONG_HEADLINE_LINES lines or more; the CSS then makes it one step smaller.
 * It is always measured without the mark, so the smaller size can't switch it
 * back off. Measured again when the width changes and once the fonts load.
 */
function useLongHeadline(text: string) {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const headline = ref.current
    if (!headline) return
    const measure = () => {
      headline.removeAttribute('data-long')
      const style = getComputedStyle(headline)
      const lineHeight =
        parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.12
      const lines = Math.round(
        headline.getBoundingClientRect().height / lineHeight,
      )
      headline.toggleAttribute('data-long', lines >= LONG_HEADLINE_LINES)
    }
    measure()
    let width = headline.getBoundingClientRect().width
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return
      width = entry.contentRect.width
      measure()
    })
    observer.observe(headline)
    let active = true
    void document.fonts?.ready.then(() => {
      if (active) measure()
    })
    return () => {
      active = false
      observer.disconnect()
    }
  }, [text])
  return ref
}

/*
 * The summary. On phones a long one starts cut to a few lines (CSS) with a
 * "See more" button; the button only appears when something is cut off.
 */
function LeadSummary({
  textRef,
}: {
  textRef: RefObject<HTMLDivElement | null>
}) {
  const { article } = usePost()
  const { t } = useStrings()
  const [expanded, setExpanded] = useState(false)
  const [cutOff, setCutOff] = useState(false)
  const summaryRef = useRef<HTMLParagraphElement>(null)
  const summaryId = useId()

  useLayoutEffect(() => {
    const summary = summaryRef.current
    if (!summary || expanded) return
    const measure = () =>
      setCutOff(summary.scrollHeight > summary.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(summary)
    return () => observer.disconnect()
  }, [article.summary, expanded])

  /*
   * "See more" doesn't make the text box taller: it keeps its current height
   * (so the image stays exactly as it is) and the full summary scrolls inside it.
   * "See less" lets go of that height and scrolls back to the headline.
   */
  const toggle = () => {
    const text = textRef.current
    if (text) {
      if (expanded) {
        text.scrollTo({ top: 0 })
        text.style.removeProperty('height')
        text.removeAttribute('data-expanded')
      } else {
        text.style.height = `${text.offsetHeight}px`
        text.setAttribute('data-expanded', '')
      }
    }
    setExpanded(!expanded)
  }

  return (
    <>
      <p
        ref={summaryRef}
        id={summaryId}
        className={
          expanded
            ? styles.summary
            : `${styles.summary} ${styles.summaryCollapsed}`
        }
      >
        {article.summary}
      </p>
      {(cutOff || expanded) && (
        <button
          type="button"
          className={styles.seeMore}
          aria-expanded={expanded}
          aria-controls={summaryId}
          onClick={toggle}
        >
          {expanded ? t.post.seeLess : t.post.seeMore}
          {expanded ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>
      )}
    </>
  )
}

/* Part 1: headline and summary, then the image. They swipe away as one. */
export function WhatHappenedPart() {
  const { article, titleId } = usePost()
  const headlineRef = useLongHeadline(article.title)
  const textRef = useRef<HTMLDivElement>(null)
  return (
    <div className={styles.whatHappened}>
      <div ref={textRef} className={styles.leadText}>
        <h2 ref={headlineRef} id={titleId} className={styles.headline}>
          {article.title}
        </h2>
        <LeadSummary textRef={textRef} />
      </div>
      <ArticleImage className={styles.leadImage} />
    </div>
  )
}

function SummaryNote({ marked = false }: { marked?: boolean }) {
  const {
    article: { aiNote },
    coverage,
  } = usePost()
  const { t } = useStrings()
  const linked = aiNote.singlePublisher
    ? [aiNote.singlePublisher]
    : coverage.status === 'loaded'
      ? uniqueLinkedPublishers(coverage.publishers).map(({ name }) => name)
      : []
  return (
    <div className={`${styles.aiNote} ${styles.summaryInfo}`}>
      {linked.length > 0 && (
        <p className={styles.linkedPublishers}>
          <strong>{t.post.why.linkedPublishers}</strong> {linked.join(' · ')}
        </p>
      )}
      <details>
        <summary>
          <span>{t.post.why.aiSummary(aiNote.sourceCount)}</span>
          <Info size={16} aria-hidden="true" />
          <span className="sr-only">{t.post.why.summaryInfo}</span>
        </summary>
        <p>
          {marked && <>{t.post.why.attributed} </>}
          {aiNote.uncertainty ?? t.post.why.notCompared}
        </p>
      </details>
    </div>
  )
}

export function WhyPart() {
  const { article, coverage } = usePost()
  const { t } = useStrings()
  const { why, whySummary, aiNote } = article
  const uncertainty = aiNote.uncertainty ?? t.post.why.notCompared

  // No structured analysis, but the story has a summary (or its translation): show it.
  if (!why && whySummary) {
    const paragraphs = attributedSummary(
      whySummary,
      coverage.status === 'loaded' ? coverage.publishers : [],
      !!article.translatedInto,
    )
    const marked = paragraphs.some((spans) =>
      spans.some(({ publishers }) => publishers),
    )
    const headings = whySummary.map((_, i) =>
      summaryHeading(whySummary, i, !!article.translatedInto),
    )
    return (
      <div className={styles.part}>
        <p className={styles.eyebrow}>{t.post.parts.why}</p>
        <div className={styles.articleBody}>
          {paragraphs.map((spans, i) => {
            const heading = headings[i]
            if (heading)
              return (
                <h3 className={styles.summaryTopic} key={i}>
                  {heading}
                </h3>
              )

            const publishers = paragraphPublishers(spans)
            if (publishers)
              return (
                <div
                  className={styles.sourceContribution}
                  style={{
                    borderInlineStartColor: publisherAccent(publishers),
                  }}
                  key={i}
                >
                  <span className={styles.contributionPublisher}>
                    {publishers.join(' · ')}
                  </span>
                  <p>{spans[0].text}</p>
                </div>
              )

            return (
              <p key={i}>
                {/* Keep attribution inline so nearby qualifications stay in the same paragraph. */}
                {spans.map(({ text, publishers, cues }, j) => {
                  if (!publishers || !cues)
                    return <Fragment key={j}>{text}</Fragment>
                  const accent = publisherAccent(publishers)
                  return (
                    <Fragment key={j}>
                      {cues.map(({ start, end }, k) => (
                        <Fragment key={start}>
                          {text.slice(cues[k - 1]?.end ?? 0, start)}
                          <span
                            className={styles.sourceCue}
                            style={{ textDecorationColor: accent }}
                          >
                            {text.slice(start, end)}
                          </span>
                        </Fragment>
                      ))}
                      {text.slice(cues.at(-1)?.end)}
                    </Fragment>
                  )
                })}
              </p>
            )
          })}
        </div>
        <SummaryNote marked={marked} />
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
      <SummaryNote />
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
  const { article, coverage } = usePost()
  const { t } = useStrings()
  const { otherSources } = article.readMore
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
