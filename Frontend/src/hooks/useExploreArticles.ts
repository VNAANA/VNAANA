import { useCallback, useRef } from 'react'
import {
  EXPLORE_SIZE,
  exploreFilterFromKey,
  exploreFilterKey,
  fetchExploreStories,
  toExploreItem,
} from '../utils/explore'
import type { ExploreFilter, ExploreItem } from '../utils/explore'
import { useInfiniteList } from './useInfiniteList'
import type { PageLoader } from './useInfiniteList'

/*
 * Explore's stories, newest first, EXPLORE_SIZE at a time. Starts again from
 * offset 0 when the selected tags or the search change. Stories the user
 * already viewed are left out (see fetchExploreStories); the views counted are
 * the ones from before the first page loaded, so paging stays steady.
 */
export function useExploreArticles(filter: ExploreFilter) {
  // The filter object is new on every render; the key only changes with the tags or search.
  const key = exploreFilterKey(filter)
  const startedAt = useRef(new Date(0))
  const loadPage = useCallback<PageLoader<ExploreItem, null>>(
    async (offset, _source, signal) => {
      if (offset === 0) startedAt.current = new Date()
      const stories = await fetchExploreStories(
        exploreFilterFromKey(key),
        offset,
        startedAt.current,
        signal,
      )
      return {
        items: stories.map(toExploreItem),
        received: stories.length,
        source: null,
        done: stories.length < EXPLORE_SIZE,
      }
    },
    [key],
  )

  return useInfiniteList(loadPage, key)
}
