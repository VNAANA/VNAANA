import { useCallback, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { ProviderOverview } from './components/AdminDashboard/ProviderOverview'
import { BriefingCard } from './components/BriefingCard/BriefingCard'
import { ExplorePage } from './components/ExplorePage/ExplorePage'
import { FeedPost } from './components/FeedPost/FeedPost'
import { PostSkeleton } from './components/FeedPost/PostSkeleton'
import { LoginPage } from './components/LoginPage/LoginPage'
import { MobileTabBar, MobileTopBar } from './components/Navigation/MobileBars'
import { Sidebar } from './components/Navigation/Sidebar'
import { ProfilePage } from './components/ProfilePage/ProfilePage'
import { RegisterPage } from './components/RegisterPage/RegisterPage'
import { useHash } from './hooks/useHash'
import { OnboardingDialog } from './components/Onboarding/OnboardingDialog'
import { useAuth } from './hooks/useAuth'
import { useTopicPreferences } from './hooks/useTopicPreferences'
import { useFeedStories } from './hooks/useFeedStories'
import { useLoadMoreTrigger } from './hooks/useInfiniteList'
import { useStrings } from './hooks/useStrings'
import { getAccount } from './utils/account'
import { exploreFilterFromHash, isExploreHash } from './utils/explore'
import { readStorage, writeStorage } from './utils/storage'
import { AdminDashboard } from './components/AdminDashboard/AdminDashboard'
import { DashboardAccessGuard } from './components/AdminDashboard/DashboardAccessGuard'
import styles from './App.module.css'

// Session storage: the briefing comes back in a new browser session, like a new morning notification.
const BRIEFING_STORAGE_KEY = 'vnaana.briefingDismissed'

export default function App() {
  const hash = useHash()
  const auth = useAuth()
  const feed = useFeedStories(
    auth.session?.user.id ?? null,
    !auth.checkingSession,
  )
  const { t } = useStrings()
  const topicState = useTopicPreferences()
  const metadata = auth.session?.user.user_metadata
  const displayName = [
    metadata?.given_name,
    metadata?.full_name,
    metadata?.name,
  ].find(
    (value): value is string =>
      typeof value === 'string' && value.trim().length > 0,
  )
  const firstName = displayName?.trim()
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => new Set())
  const [briefingDismissed, setBriefingDismissed] = useState(
    () => readStorage(BRIEFING_STORAGE_KEY, 'session') === 'true',
  )
  const feedRef = useRef<HTMLElement>(null)
  const loadMoreRef = useLoadMoreTrigger(
    feedRef,
    feed.loadMore,
    feed.articles.length,
    feed.status === 'ready' && feed.hasMore && !feed.loadMoreFailed,
  )

  const dismissBriefing = () => {
    setBriefingDismissed(true)
    writeStorage(BRIEFING_STORAGE_KEY, 'true', 'session')
    // The close button disappears, so move keyboard focus to the feed.
    feedRef.current?.focus()
  }

  const markOpened = useCallback((articleId: string) => {
    setOpenedIds((ids) =>
      ids.has(articleId) ? ids : new Set(ids).add(articleId),
    )
  }, [])

  const dashboardPath = window.location.pathname
  const providerOverviewMatch = dashboardPath.match(
    /^\/dashboard\/providers\/([^/]+)\/?$/,
  )

  if (providerOverviewMatch) {
    return (
      <DashboardAccessGuard
        token={auth.session?.access_token ?? null}
        checkingSession={auth.checkingSession}
      >
        <ProviderOverview
          token={auth.session?.access_token ?? null}
          checkingSession={auth.checkingSession}
          providerId={decodeURIComponent(providerOverviewMatch[1])}
        />
      </DashboardAccessGuard>
    )
  }

  if (dashboardPath === '/dashboard' || dashboardPath === '/dashboard/') {
    return (
      <DashboardAccessGuard
        token={auth.session?.access_token ?? null}
        checkingSession={auth.checkingSession}
      >
        <AdminDashboard
          token={auth.session?.access_token ?? null}
          checkingSession={auth.checkingSession}
        />
      </DashboardAccessGuard>
    )
  }

  // Onboarding, after login or registration, once the backend profile is loaded
  // and until it is completed: one pop-up with two slides, consent (Accept /
  // Deny) and then topics. Saving or skipping the topics completes it.
  const onboardingPrompt = auth.session !== null &&
    topicState.userId !== null &&
    !topicState.onboardingCompleted && <OnboardingDialog />

  if (hash === '#login')
    return (
      <>
        <LoginPage auth={auth} />
        {onboardingPrompt}
      </>
    )
  if (hash === '#sign-up')
    return (
      <>
        <RegisterPage auth={auth} />
        {onboardingPrompt}
      </>
    )
  // "#profile", also with an old "?tab=…" left in a bookmark.
  if (hash.split('?')[0] === '#profile')
    return (
      <>
        <ProfilePage auth={auth} />
        {onboardingPrompt}
      </>
    )

  const account = getAccount(auth.session)
  if (isExploreHash(hash)) {
    return (
      <div className={styles.app}>
        {/* "#explore" would also set the filter, so the skip link moves focus itself. */}
        <a href="#explore" className={styles.skipLink} onClick={skipToMain}>
          {t.explore.skipToContent}
        </a>
        <Sidebar
          account={account}
          checkingSession={auth.checkingSession}
          current="explore"
        />
        <MobileTopBar />
        <ExplorePage filter={exploreFilterFromHash(hash)} />
        <MobileTabBar
          account={account}
          checkingSession={auth.checkingSession}
          current="explore"
        />
        {onboardingPrompt}
      </div>
    )
  }

  const articles = feed.articles
  const forYouCount = articles.filter(
    (article) => article.feedReason === 'forYou',
  ).length
  // Articles without scraped content have no read time; count those as a one-minute skim.
  const readMinutes = articles.reduce(
    (sum, article) => sum + (article.readMore.readMinutes ?? 1),
    0,
  )
  const newest = articles.reduce<Date | undefined>(
    (latest, article) =>
      !latest || article.publishedAt > latest ? article.publishedAt : latest,
    undefined,
  )

  return (
    <div className={styles.app}>
      <a href="#feed" className={styles.skipLink}>
        {t.feed.skipToFeed}
      </a>
      <Sidebar
        account={account}
        checkingSession={auth.checkingSession}
        current="forYou"
      />
      <MobileTopBar />

      {/*
        The feed scrolls on its own and snaps to one post at a time:
        every post sits in a full-height "slide".
      */}
      <main
        ref={feedRef}
        id="feed"
        className={styles.feed}
        tabIndex={-1}
        aria-label={t.feed.label}
      >
        {auth.backendStatus && (
          <p role="status">{t.auth[auth.backendStatus]}</p>
        )}
        {!briefingDismissed && feed.status === 'ready' && (
          <div className={styles.intro}>
            <div className={styles.column}>
              <BriefingCard
                firstName={firstName}
                forYouCount={forYouCount}
                dontMissCount={articles.length - forYouCount}
                openedCount={openedIds.size}
                readMinutes={readMinutes}
                updatedAt={newest ? updatedLabel(newest, t.locale) : ''}
                onDismiss={dismissBriefing}
              />
            </div>
          </div>
        )}

        {feed.status === 'loading' && (
          <div className={styles.slide}>
            <div className={styles.column}>
              <p className="sr-only" role="status">
                {t.feed.loading}
              </p>
              <PostSkeleton />
            </div>
          </div>
        )}
        {feed.status === 'error' && (
          <div className={styles.feedMessage} role="alert">
            <p>{t.feed.loadFailed}</p>
            <button
              type="button"
              className={styles.retry}
              onClick={feed.reload}
            >
              {t.feed.retry}
            </button>
          </div>
        )}

        {articles.map((article) => (
          <div key={article.id} className={styles.slide}>
            <div className={styles.column}>
              <FeedPost article={article} onOpened={markOpened} />
            </div>
          </div>
        ))}

        {/* Coming near this loads the next page of stories. */}
        {feed.status === 'ready' && feed.hasMore && (
          <div ref={loadMoreRef} aria-hidden="true" />
        )}
        {feed.loadingMore && (
          <div className={styles.slide}>
            <div className={styles.column}>
              <p className="sr-only" role="status">
                {t.feed.loadingMore}
              </p>
              <PostSkeleton />
            </div>
          </div>
        )}
        {feed.loadMoreFailed && (
          <div className={styles.feedMessage} role="alert">
            <p>{t.feed.loadMoreFailed}</p>
            <button
              type="button"
              className={styles.retry}
              onClick={feed.loadMore}
            >
              {t.feed.retry}
            </button>
          </div>
        )}

        {feed.status === 'ready' && !feed.hasMore && (
          <footer className={styles.feedEnd}>
            <p>{articles.length > 0 ? t.feed.caughtUp : t.feed.empty}</p>
          </footer>
        )}
      </main>

      <MobileTabBar
        account={account}
        checkingSession={auth.checkingSession}
        current="forYou"
      />
      {onboardingPrompt}
    </div>
  )
}

function skipToMain(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
  document.querySelector<HTMLElement>('main')?.focus()
}

/* "08:10" for today, "4 Nov 08:10" for older articles. */
function updatedLabel(date: Date, locale: string) {
  const time = date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} ${time}`
}
