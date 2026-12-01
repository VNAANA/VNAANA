import { useState } from 'react'
import type { Article } from '../types'
import { useTopicPreferences } from './useTopicPreferences'
import { fetchFeedPage, FEED_PAGE_SIZE, toArticle } from '../utils/stories'
import { useInfiniteList } from './useInfiniteList'
import type { PageLoader } from './useInfiniteList'

/* `source` is true for the personal "For you" feed, false for the general stories. */
const loadFeedPage: PageLoader<Article, boolean> = async (
  offset,
  personal,
  signal,
) => {
  const page = await fetchFeedPage(offset, personal, signal)
  return {
    items: page.stories.map((story) =>
      toArticle(story, page.personal ? 'forYou' : 'dontMiss'),
    ),
    received: page.stories.length,
    source: page.personal,
    done: page.stories.length < FEED_PAGE_SIZE,
  }
}

/*
 * The For you feed, FEED_PAGE_SIZE stories at a time. Signed in with a personal
 * feed: GET /stories/for-you. Otherwise (signed out, consent denied, still
 * locked): the latest published stories, the same anonymous feed for everyone.
 * Starts again when the signed-in user changes or accepts/denies consent, and
 * waits until the session has been checked so it doesn't load twice.
 */
export function useFeedStories(userId: string | null, sessionChecked: boolean) {
  const personalisationVersion = usePersonalisationVersion()
  const list = useInfiniteList(
    loadFeedPage,
    `${userId}:${personalisationVersion}`,
    sessionChecked,
  )
  return { ...list, articles: list.items }
}

/*
 * Goes up by one each time the loaded profile's consent changes (the onboarding
 * pop-up or the profile switch) or onboarding gets completed (the topics can
 * unlock the personal feed). The profile loading in the first place doesn't
 * count: the first page already asked the backend, so reloading then would
 * only fetch the same feed twice.
 */
function usePersonalisationVersion() {
  const { userId, analyticsConsent, onboardingCompleted } =
    useTopicPreferences()
  const [seen, setSeen] = useState({
    userId,
    consent: analyticsConsent,
    onboarded: onboardingCompleted,
    version: 0,
  })
  if (
    seen.userId !== userId ||
    seen.consent !== analyticsConsent ||
    seen.onboarded !== onboardingCompleted
  ) {
    const changed = userId !== null && seen.userId === userId
    setSeen({
      userId,
      consent: analyticsConsent,
      onboarded: onboardingCompleted,
      version: seen.version + (changed ? 1 : 0),
    })
  }
  return seen.version
}
