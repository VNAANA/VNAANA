import { useTopicPreferences } from './useTopicPreferences'

/*
 * True once a signed-in user's backend profile has loaded. Actions that are
 * stored for the user (save, translate) need that profile, so they are only
 * offered then. While signed out, or for the moment the profile is still
 * loading, this is false.
 */
export function useSignedIn() {
  return useTopicPreferences().userId !== null
}

/*
 * True for a signed-in user who accepted personalisation. Like, dislike and
 * "Not interested" are signals for the For You ranking, which the backend only
 * stores with consent; after Deny the user browses anonymously, like signed out.
 */
export function usePersonalised() {
  const { userId, analyticsConsent } = useTopicPreferences()
  return userId !== null && analyticsConsent
}
