import { useEffect, useState } from 'react'
import type { Coverage } from '../types'
import type { LinkedPublisher } from '../utils/summaryAttribution'
import { fetchCoverage } from '../utils/stories'

export type CoverageState =
  | { status: 'idle' | 'loading' | 'failed'; items: [] }
  | { status: 'loaded'; items: Coverage[]; publishers: LinkedPublisher[] }

/* Loaded once per story, so a post that scrolls out of view and back doesn't ask again. */
const loaded = new Map<string, Extract<CoverageState, { status: 'loaded' }>>()

const IDLE: CoverageState = { status: 'idle', items: [] }

/*
 * The story's other articles for the "Read more" part. Only fetched once
 * `enabled` (the reader moved past part 1), and only for stories that group
 * more than the lead article. `retry` asks again after a failure.
 */
export function useCoverage(
  storyId: string,
  leadUrl: string,
  otherSources: number,
  enabled: boolean,
) {
  const [state, setState] = useState<{
    key: string
    value: CoverageState
  } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = `${storyId}:${attempt}`
  const cached = loaded.get(storyId)
  const wanted = enabled && otherSources > 0 && !cached

  useEffect(() => {
    if (!wanted) return
    const controller = new AbortController()
    fetchCoverage(storyId, leadUrl, controller.signal).then(
      (coverage) => {
        const value = { status: 'loaded' as const, ...coverage }
        loaded.set(storyId, value)
        setState({ key, value })
      },
      () => {
        if (!controller.signal.aborted)
          setState({ key, value: { status: 'failed', items: [] } })
      },
    )
    return () => controller.abort()
  }, [wanted, storyId, leadUrl, key])

  const value: CoverageState = cached
    ? cached
    : state?.key === key
      ? state.value
      : wanted
        ? { status: 'loading', items: [] }
        : IDLE

  return { ...value, retry: () => setAttempt((n) => n + 1) }
}
