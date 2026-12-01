import { useEffect } from 'react'
import type { RefObject } from 'react'
import { logStorySeen } from '../utils/engagement'

/*
 * A post counts as seen once half of it is on screen, or, for a post taller
 * than that, once it fills half the screen. No minimum time: scrolling past
 * counts too. Only the first time is reported (logStorySeen sends it once).
 */
export const SEEN_SHARE = 0.5

export function isSeen(
  entry: Pick<
    IntersectionObserverEntry,
    'isIntersecting' | 'intersectionRatio' | 'intersectionRect' | 'rootBounds'
  >,
) {
  if (!entry.isIntersecting) return false
  if (entry.intersectionRatio >= SEEN_SHARE) return true
  const screen = entry.rootBounds?.height ?? 0
  return screen > 0 && entry.intersectionRect.height >= screen * SEEN_SHARE
}

export function useStorySeen(
  ref: RefObject<HTMLElement | null>,
  storyId: string,
  enabled = true,
) {
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element || typeof IntersectionObserver === 'undefined')
      return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(isSeen)) {
          logStorySeen(storyId)
          observer.disconnect()
        }
      },
      // Several steps, so a tall post is noticed as it fills the screen.
      { threshold: [0, 0.1, 0.25, SEEN_SHARE, 0.75, 1] },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, storyId, enabled])
}
