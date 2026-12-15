import { useEffect, useRef, useState } from 'react'
import { useStrings } from '../../hooks/useStrings'
import {
  finishOnboarding,
  readTopicState,
  setConsent,
  setTopicPreferences,
} from '../../utils/topicPreferences'
import { TopicPreferencesEditor } from '../TopicPreferences/TopicPreferencesEditor'
import type { TopicLists } from '../TopicPreferences/TopicPreferencesEditor'
import styles from './Onboarding.module.css'

type Step = 'consent' | 'topics'

/*
 * The onboarding pop-up, shown by App while the profile's onboarding is not
 * completed. Two slides, always starting at the first:
 * 1. Consent: Accept (For You is personalised) or Deny (it stays anonymous,
 *    like signed out). Saved straight away (PUT /users/{id}/consent).
 *    Accept goes on to the topics; Deny skips them and completes onboarding,
 *    since topics aren't used without personalisation. Changeable later on
 *    the profile page.
 * 2. Topics: up to 3 liked and 3 disliked. Save stores them and completes
 *    onboarding; "Skip for now" only completes it. Back returns to slide 1.
 *    The topics can't be changed afterwards.
 * A native modal <dialog> keeps focus inside. Escape does nothing on the
 * consent slide (the user picks one) and skips on the topics slide.
 */
export function OnboardingDialog() {
  const { t } = useStrings()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState<Step>('consent')
  const [draft, setDraft] = useState<TopicLists>(
    () => readTopicState().preferences,
  )
  // Which button's request is running, so only that button shows progress.
  const [pending, setPending] = useState<
    'accept' | 'deny' | 'save' | 'skip' | null
  >(null)
  const busy = pending !== null
  const [failed, setFailed] = useState(false)
  const firstRender = useRef(true)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  // A new slide: start keyboard and screen reader users at its title.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [step])

  const run = async (
    kind: NonNullable<typeof pending>,
    action: () => Promise<void>,
  ) => {
    if (busy) return
    setPending(kind)
    setFailed(false)
    try {
      await action()
    } catch {
      setFailed(true)
    } finally {
      setPending(null)
    }
  }

  const go = (next: Step) => {
    setFailed(false)
    setStep(next)
  }

  // Deny skips the topics: without personalisation they wouldn't be used,
  // so onboarding is completed straight away and App removes this pop-up.
  const answer = (consent: boolean) =>
    run(consent ? 'accept' : 'deny', async () => {
      await setConsent(consent)
      if (consent) go('topics')
      else await finishOnboarding()
    })

  // Either way onboarding is completed; App then removes this pop-up.
  const save = () =>
    run('save', async () => {
      await setTopicPreferences(draft)
      await finishOnboarding()
    })
  const skip = () => run('skip', finishOnboarding)

  const titleId = `onboarding-${step}-title`
  const introId = `onboarding-${step}-intro`

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={introId}
      aria-busy={busy || undefined}
      onCancel={(event) => {
        // Let React unmount the dialog instead of the browser closing it underneath us.
        event.preventDefault()
        if (step === 'topics') void skip()
      }}
    >
      {step === 'consent' ? (
        <>
          <h2
            ref={titleRef}
            id={titleId}
            className={styles.title}
            tabIndex={-1}
          >
            {t.consentPrompt.title}
          </h2>
          <p id={introId} className={styles.intro}>
            {t.consentPrompt.text}
          </p>

          <p className={styles.error} role="alert">
            {failed && t.consentPrompt.saveFailed}
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.skip}
              onClick={() => void answer(false)}
              disabled={busy}
            >
              {pending === 'deny' ? t.topicPrefs.saving : t.consentPrompt.deny}
            </button>
            <button
              type="button"
              className={styles.save}
              onClick={() => void answer(true)}
              disabled={busy}
            >
              {pending === 'accept'
                ? t.topicPrefs.saving
                : t.consentPrompt.accept}
            </button>
          </div>
        </>
      ) : (
        <>
          <h2
            ref={titleRef}
            id={titleId}
            className={styles.title}
            tabIndex={-1}
          >
            {t.topicPrefs.title}
          </h2>
          <p id={introId} className={styles.intro}>
            {t.topicPrefs.intro}
          </p>

          <TopicPreferencesEditor value={draft} onChange={setDraft} />

          <p className={styles.error} role="alert">
            {failed && t.topicPrefs.saveFailed}
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.skip} ${styles.back}`}
              onClick={() => go('consent')}
              disabled={busy}
            >
              {t.onboarding.back}
            </button>
            <button
              type="button"
              className={styles.skip}
              onClick={() => void skip()}
              disabled={busy}
            >
              {pending === 'skip' ? t.topicPrefs.saving : t.topicPrefs.skip}
            </button>
            <button
              type="button"
              className={styles.save}
              onClick={() => void save()}
              disabled={busy}
            >
              {pending === 'save' ? t.topicPrefs.saving : t.topicPrefs.save}
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
