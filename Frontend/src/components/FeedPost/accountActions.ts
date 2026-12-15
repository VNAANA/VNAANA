export type ActionKind = 'like' | 'dislike' | 'share' | 'save'

/* Stored for the user's account, so not offered while signed out. Share works for anyone. */
export const ACCOUNT_ACTIONS: readonly ActionKind[] = [
  'like',
  'dislike',
  'save',
]

/*
 * Signals for the For You ranking, so also not offered after the user denied
 * personalisation: the backend doesn't store them without consent.
 */
export const PERSONALISATION_ACTIONS: readonly ActionKind[] = [
  'like',
  'dislike',
]
