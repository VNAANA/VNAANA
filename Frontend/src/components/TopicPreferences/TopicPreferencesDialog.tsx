import { useEffect, useRef, useState } from 'react'
import { useStrings } from '../../hooks/useStrings'
import {
  finishOnboarding,
  readTopicState,
  setTopicPreferences,
} from '../../utils/topicPreferences'
import { TopicPreferencesEditor } from './TopicPreferencesEditor'
import type { TopicLists } from './TopicPreferencesEditor'
import styles from './TopicPreferences.module.css'

/*
 * The one-time onboarding pop-up that asks which topics the user likes and
 * dislikes. App shows it while the profile's onboarding is not completed.
 * Save stores the topics (liked ones with PUT /users/{id}/tags, both lists with
 * PUT /users/{id}/preferences) and completes onboarding; "Skip for now" only
 * completes onboarding. Either way the pop-up then closes by itself and the
 * topics can't be changed afterwards.
 * A native modal <dialog> keeps focus inside and closes on Escape (same as Skip).
 */
export function TopicPreferencesDialog() {
  const { t } = useStrings()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState<TopicLists>(
    () => readTopicState().preferences,
  )
  // Which button's request is running, so only that button shows progress.
  const [pending, setPending] = useState<'save' | 'skip' | null>(null)
  const busy = pending !== null
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  const run = async (kind: 'save' | 'skip', action: () => Promise<void>) => {
    if (busy) return
    setPending(kind)
    setFailed(false)
    try {
      await action()
    } catch {
      setFailed(true)
      setPending(null)
    }
  }

  const save = () =>
    run('save', async () => {
      await setTopicPreferences(draft)
      await finishOnboarding()
    })

  // Skipping saves no topics, only completes onboarding so it isn't asked again.
  const skip = () => run('skip', finishOnboarding)

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="topic-dialog-title"
      aria-describedby="topic-dialog-intro"
      aria-busy={busy || undefined}
      onCancel={(event) => {
        // Let React unmount the dialog instead of the browser closing it underneath us.
        event.preventDefault()
        void skip()
      }}
    >
      <h2 id="topic-dialog-title" className={styles.title}>
        {t.topicPrefs.title}
      </h2>
      <p id="topic-dialog-intro" className={styles.intro}>
        {t.topicPrefs.intro}
      </p>

      <TopicPreferencesEditor value={draft} onChange={setDraft} />

      <p className={styles.error} role="alert">
        {failed && t.topicPrefs.saveFailed}
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.skip}
          onClick={() => void skip()}
          disabled={busy}
        >
          {t.topicPrefs.skip}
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
    </dialog>
  )
}
