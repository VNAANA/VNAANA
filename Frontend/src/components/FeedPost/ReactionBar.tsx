import {
  Bookmark,
  Check,
  Heart,
  HeartOff,
  Share2,
  Sparkles,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { usePersonalised, useSignedIn } from '../../hooks/useSignedIn'
import { useStrings } from '../../hooks/useStrings'
import { FilledHeartOff } from './FilledHeartOff'
import { usePost } from './PostContext'
import styles from './ReactionBar.module.css'

import { ACCOUNT_ACTIONS, PERSONALISATION_ACTIONS } from './accountActions'
import type { ActionKind } from './accountActions'

export type { ActionKind }

/* One reaction button. Reads its state from the post, so it can be placed anywhere. */
export function ActionButton({ kind }: { kind: ActionKind }) {
  const { actions } = usePost()
  const { t } = useStrings()
  const signedIn = useSignedIn()
  const personalised = usePersonalised()
  const labels = t.post.reactions
  if (!signedIn && ACCOUNT_ACTIONS.includes(kind)) return null
  if (!personalised && PERSONALISATION_ACTIONS.includes(kind)) return null

  const config: Record<
    ActionKind,
    {
      label: string
      Icon: LucideIcon | typeof FilledHeartOff
      onClick: () => void
      pressed?: boolean
      /** Pressed icons are filled, unless the icon draws its own pressed look (dislike). */
      fillWhenPressed?: boolean
      /** Extra class for the pressed colour. */
      className?: string
    }
  > = {
    like: {
      label: labels.like,
      Icon: Heart,
      onClick: actions.toggleLike,
      pressed: actions.liked,
    },
    // A crossed-out heart next to Like: an outline, and a solid dark one once
    // pressed (stored as a dislike); tap again to undo.
    dislike: {
      label: labels.dislike,
      Icon: actions.disliked ? FilledHeartOff : HeartOff,
      onClick: actions.toggleDislike,
      pressed: actions.disliked,
      fillWhenPressed: false,
      className: styles.dark,
    },
    share: {
      label: actions.linkCopied ? labels.linkCopied : labels.share,
      Icon: actions.linkCopied ? Check : Share2,
      onClick: actions.share,
    },
    save: {
      label: actions.saved ? labels.saved : labels.save,
      Icon: Bookmark,
      onClick: actions.toggleSave,
      pressed: actions.saved,
    },
  }
  const {
    label,
    Icon,
    onClick,
    pressed,
    fillWhenPressed = true,
    className,
  } = config[kind]

  return (
    <button
      type="button"
      className={className ? `${styles.action} ${className}` : styles.action}
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
    >
      <Icon
        size={20}
        aria-hidden="true"
        fill={pressed && fillWhenPressed ? 'currentColor' : 'none'}
      />
    </button>
  )
}

export function AskNovaButton() {
  const { actions } = usePost()
  const { t } = useStrings()
  return (
    <button
      type="button"
      className={styles.ask}
      onClick={() => actions.askNova()}
    >
      <Sparkles size={18} aria-hidden="true" />
      {t.nova.askNova}
    </button>
  )
}

/* A row of reaction buttons with the Ask Nova button at the end. */
export function ReactionBar({ kinds }: { kinds: ActionKind[] }) {
  const { t } = useStrings()
  return (
    <div
      className={styles.bar}
      role="group"
      aria-label={t.post.reactions.group}
    >
      {kinds.map((kind) => (
        <ActionButton key={kind} kind={kind} />
      ))}
      <div className={styles.end}>
        <AskNovaButton />
      </div>
    </div>
  )
}
