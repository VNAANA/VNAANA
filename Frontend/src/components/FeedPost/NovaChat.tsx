import { useEffect, useRef, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { Info, SendHorizontal } from 'lucide-react'
import { useStrings } from '../../hooks/useStrings'
import { MAX_NOVA_QUESTION_CHARS } from '../../utils/nova'
import { usePost } from './PostContext'
import { SuggestionChips } from './SuggestionChips'
import styles from './NovaChat.module.css'

/*
 * Ask Nova inside the post (part 3, "Read more").
 * NovaChatLog shows the conversation; NovaComposer is the chips + input bar
 * pinned to the bottom of the part.
 */

export function NovaChatLog() {
  const { chat } = usePost()
  const { t } = useStrings()

  return (
    <div
      className={styles.log}
      role="log"
      aria-live="polite"
      aria-label={t.nova.conversation}
    >
      {chat.messages.length === 0 && (
        <p className={styles.intro}>
          {chat.available ? t.nova.storyOnly : t.nova.missingText}
        </p>
      )}
      {chat.messages.map((message) =>
        message.from === 'user' ? (
          <p key={message.id} className={styles.user}>
            <span className="sr-only">{t.nova.youAsked}</span>
            {message.text}
          </p>
        ) : 'error' in message ? (
          <p key={message.id} className={styles.nova}>
            {t.nova.errors[message.error]}
          </p>
        ) : (
          <div key={message.id} className={styles.nova}>
            <span className="sr-only">{t.nova.novaReplied}</span>
            {message.answer.status === 'insufficient_information' && (
              <strong>{t.nova.notAnswered}</strong>
            )}
            <p>{message.answer.text}</p>
            {message.answer.sources.length > 0 && (
              <div className={styles.sources}>
                <strong>{t.nova.sources}</strong>
                <ul>
                  {message.answer.sources.map((url) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {chat.sourceLabels[url] ?? sourceDomain(url)}
                        <span className="sr-only">
                          {' '}
                          {t.common.opensInNewTab}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className={styles.uncertain}>
              <Info size={14} aria-hidden="true" />
              <span>
                <strong>{t.nova.notCertain}</strong>{' '}
                {message.answer.uncertainty}
              </span>
            </p>
          </div>
        ),
      )}
      {chat.pending && (
        <p className={styles.typing}>
          <span className={styles.typingDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {t.nova.checking}
        </p>
      )}
    </div>
  )
}

/* "nos.nl" for https://www.nos.nl/artikel/…; the whole URL if it can't be parsed. */
function sourceDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// Room left between the input and the top of the on-screen keyboard.
const KEYBOARD_GAP_PX = 12

// After focus, check again at these moments (ms): the keyboard slides in and
// Ask Nova's carousel move (0.35s) settle at slightly different times.
const REVEAL_CHECKS_MS = [120, 400, 800, 1300]

/* Every ancestor that can scroll up and down, nearest first (part, feed or Explore reader, page). */
function scrollParents(element: HTMLElement): HTMLElement[] {
  const found: HTMLElement[] = []
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    )
      found.push(node)
  }
  if (document.scrollingElement instanceof HTMLElement)
    found.push(document.scrollingElement)
  return found
}

/* How far the input's bottom (plus a small gap) reaches below what is visible. */
function keyboardOverlap(input: HTMLElement): number {
  const viewport = window.visualViewport
  const visibleBottom = viewport
    ? viewport.offsetTop + viewport.height
    : window.innerHeight
  return input.getBoundingClientRect().bottom + KEYBOARD_GAP_PX - visibleBottom
}

/*
 * Phones: while the input has focus, keep it above the on-screen keyboard.
 *
 * Tapping the input lets the browser move it into view itself, but focus
 * from Ask Nova (which also slides the carousel to the chat) doesn't, so this
 * must do it alone. The keyboard opens a moment after focus and changes the
 * visual viewport, so it checks on every viewport resize and a few times
 * after focus. Each check scrolls the nearest scroll area as far as it can,
 * then the next one out, until the input is above the keyboard.
 *
 * While typing, the feed stops snapping (html[data-typing], global.css), or it
 * would pull the post back to its top and the input under the keyboard again.
 */
function useKeepAboveKeyboard(inputRef: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const viewport = window.visualViewport
    let timers: number[] = []

    const check = () => {
      if (document.activeElement !== input) return
      for (const area of scrollParents(input)) {
        const overlap = keyboardOverlap(input)
        if (overlap <= 0) return
        area.scrollTop += overlap
      }
    }
    const clearChecks = () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers = []
    }
    const reveal = () => {
      clearChecks()
      timers = REVEAL_CHECKS_MS.map((ms) => window.setTimeout(check, ms))
    }
    const onFocus = () => {
      document.documentElement.dataset.typing = ''
      viewport?.addEventListener('resize', reveal)
      reveal()
    }
    const onBlur = () => {
      clearChecks()
      viewport?.removeEventListener('resize', reveal)
      delete document.documentElement.dataset.typing
    }

    input.addEventListener('focus', onFocus)
    input.addEventListener('blur', onBlur)
    return () => {
      input.removeEventListener('focus', onFocus)
      input.removeEventListener('blur', onBlur)
      if (document.activeElement === input) onBlur()
    }
  }, [inputRef])
}

export function NovaComposer() {
  const { article, chat, composerFocusRequest } = usePost()
  const { t } = useStrings()
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = `${article.id}-nova-input`
  useKeepAboveKeyboard(inputRef)

  // An Ask Nova button elsewhere in the post asked for the input to be focused.
  // preventScroll stops the browser from scrolling the carousel or the feed.
  useEffect(() => {
    if (composerFocusRequest > 0)
      inputRef.current?.focus({ preventScroll: true })
  }, [composerFocusRequest])

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void chat.send(draft)
    setDraft('')
  }

  return (
    <div className={styles.composer}>
      <SuggestionChips
        onPick={(question) => void chat.send(question)}
        tone="row"
        disabled={!chat.available || chat.pending}
      />
      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor={inputId} className="sr-only">
          {t.nova.inputLabel}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className={styles.input}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t.nova.placeholder}
          autoComplete="off"
          maxLength={MAX_NOVA_QUESTION_CHARS}
          disabled={!chat.available || chat.pending}
        />
        <button
          type="submit"
          className={styles.send}
          aria-label={t.nova.send}
          disabled={!chat.available || chat.pending}
        >
          <SendHorizontal size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
