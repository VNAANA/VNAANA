import { useCallback, useEffect, useState } from 'react'
import { DashboardAnalytics } from './DashboardAnalytics'
import { ResponseCodeChart } from './ResponseCodeChart'
import {
  DashboardApiError,
  getDashboardArticles,
  getDashboardSummary,
  getProviderDashboardStats,
  getResponseCodeDistribution,
  updateProviderStatus,
} from './dashboardApi'
import type {
  DashboardArticle,
  DashboardArticleFilters,
  DashboardSummary,
  ProviderDashboardStats,
  ResponseCodeDistribution,
} from './dashboardTypes'
import styles from './AdminDashboard.module.css'

type Props = {
  token: string | null
  checkingSession: boolean
}

const PAGE_SIZE = 20

function formatDate(value: string | null) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatRate(value: number | null) {
  return value === null ? '—' : `${value.toFixed(1)}%`
}

function errorMessage(error: unknown) {
  if (error instanceof DashboardApiError) {
    if (error.status === 401)
      return 'Your session has expired. Please sign in again.'
    if (error.status === 403)
      return 'Your account does not have administrator access.'
    return error.message
  }

  return error instanceof Error ? error.message : 'Something went wrong.'
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string
  value: string | number
  detail?: string
}) {
  return (
    <section className={styles.statCard}>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statValue}>{value}</p>
      {detail && <p className={styles.statDetail}>{detail}</p>}
    </section>
  )
}

export function AdminDashboard({ token, checkingSession }: Props) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [providers, setProviders] = useState<ProviderDashboardStats[]>([])
  const [articles, setArticles] = useState<DashboardArticle[]>([])
  const [totalArticles, setTotalArticles] = useState(0)
  const [responseCodes, setResponseCodes] = useState<
    ResponseCodeDistribution[]
  >([])

  const [filters, setFilters] = useState<DashboardArticleFilters>({
    limit: PAGE_SIZE,
    offset: 0,
  })

  const [loading, setLoading] = useState(true)
  const [articlesLoading, setArticlesLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [articleError, setArticleError] = useState<string | null>(null)
  const [updatingProvider, setUpdatingProvider] = useState<string | null>(null)

  const loadOverview = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError(null)

    try {
      const [summaryResult, providersResult, responseCodesResult] =
        await Promise.all([
          getDashboardSummary(token),
          getProviderDashboardStats(token),
          getResponseCodeDistribution(token),
        ])

      setSummary(summaryResult)
      setProviders(providersResult)
      setResponseCodes(responseCodesResult)
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [token])

  const loadArticles = useCallback(async () => {
    if (!token) return

    setArticlesLoading(true)
    setArticleError(null)

    try {
      const result = await getDashboardArticles(token, filters)
      setArticles(result.items)
      setTotalArticles(result.total)
    } catch (loadError) {
      setArticleError(errorMessage(loadError))
    } finally {
      setArticlesLoading(false)
    }
  }, [filters, token])

  useEffect(() => {
    if (token) void loadOverview()
  }, [loadOverview, token])

  useEffect(() => {
    if (token) void loadArticles()
  }, [loadArticles, token])

  function updateFilter<K extends keyof DashboardArticleFilters>(
    key: K,
    value: DashboardArticleFilters[K],
  ) {
    setFilters((current) => ({
      ...current,
      [key]: value,
      offset: 0,
    }))
  }

  async function toggleProvider(provider: ProviderDashboardStats) {
    if (!token || updatingProvider) return

    const nextEnabled = !provider.is_enabled
    setUpdatingProvider(provider.provider_id)
    setError(null)

    try {
      await updateProviderStatus(token, provider.provider_id, nextEnabled)

      setProviders((current) =>
        current.map((item) =>
          item.provider_id === provider.provider_id
            ? { ...item, is_enabled: nextEnabled }
            : item,
        ),
      )

      await loadOverview()
    } catch (updateError) {
      setError(errorMessage(updateError))
    } finally {
      setUpdatingProvider(null)
    }
  }

  if (checkingSession) {
    return (
      <main className={styles.page}>
        <p className={styles.message}>Checking your session…</p>
      </main>
    )
  }

  if (!token) {
    return (
      <main className={styles.page}>
        <h1>Admin dashboard</h1>
        <p className={styles.message}>Please sign in to continue.</p>
      </main>
    )
  }

  const currentPage = Math.floor((filters.offset ?? 0) / PAGE_SIZE) + 1
  const pageCount = Math.max(1, Math.ceil(totalArticles / PAGE_SIZE))

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>VNAANA · ADMIN</p>
          <h1>Dashboard</h1>
          <p className={styles.subtitle}>
            Monitor providers, collected articles and scraping activity.
          </p>
        </div>

        <button
          className={styles.refreshButton}
          type="button"
          onClick={() => {
            void loadOverview()
            void loadArticles()
          }}
          disabled={loading || articlesLoading}
        >
          Refresh data
        </button>
      </header>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {error?.includes('administrator access') ? null : (
        <>
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>Overview</h2>
              {loading && <span className={styles.muted}>Loading…</span>}
            </div>

            {summary && (
              <>
                <div className={styles.statsGrid}>
                  <StatCard
                    label="Total providers"
                    value={summary.total_providers}
                    detail={`${summary.enabled_providers} enabled · ${summary.disabled_providers} disabled`}
                  />

                  <StatCard
                    label="Total articles"
                    value={summary.total_articles.toLocaleString()}
                    detail={`${summary.articles_last_7_days.toLocaleString()} in the last 7 days`}
                  />

                  <StatCard
                    label="Articles · 30 days"
                    value={summary.articles_last_30_days.toLocaleString()}
                  />

                  <StatCard
                    label="Scraping success rate"
                    value={formatRate(summary.scraping_success_rate)}
                    detail={`${summary.scraping_successful} successful`}
                  />

                  <StatCard
                    label="Scraping failed"
                    value={summary.scraping_failed}
                  />

                  <StatCard
                    label="Scraping pending"
                    value={summary.scraping_pending}
                  />
                </div>

                <DashboardAnalytics
                  timeseries={summary.timeseries}
                  funnel={summary.funnel}
                />

                <ResponseCodeChart data={responseCodes} />
              </>
            )}

            {!summary && !loading && !error && (
              <p className={styles.message}>No dashboard data available.</p>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>Providers</h2>
              <span className={styles.muted}>{providers.length} providers</span>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Status</th>
                    <th>Articles</th>
                    <th>Last 7 days</th>
                    <th>Scraping success</th>
                    <th>Last collected</th>
                    <th>Latest published</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {providers.map((provider) => (
                    <tr key={provider.provider_id}>
                      <td>
                        <a
                          className={styles.providerLink}
                          href={`/dashboard/providers/${encodeURIComponent(provider.provider_id)}`}
                        >
                          {provider.name}
                        </a>
                        <span className={styles.secondaryCell}>
                          {provider.domain}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            provider.is_enabled
                              ? styles.enabled
                              : styles.disabled
                          }
                        >
                          {provider.is_enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td>{provider.total_articles.toLocaleString()}</td>
                      <td>{provider.articles_last_7_days.toLocaleString()}</td>
                      <td>{formatRate(provider.scraping_success_rate)}</td>
                      <td>{formatDate(provider.last_collected_at)}</td>
                      <td>{formatDate(provider.latest_published_at)}</td>
                      <td>
                        <button
                          className={styles.textButton}
                          type="button"
                          disabled={updatingProvider !== null}
                          onClick={() => void toggleProvider(provider)}
                        >
                          {updatingProvider === provider.provider_id
                            ? 'Saving…'
                            : provider.is_enabled
                              ? 'Disable'
                              : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!loading && providers.length === 0 && (
                    <tr>
                      <td colSpan={8} className={styles.emptyCell}>
                        No providers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>Articles</h2>
              <span className={styles.muted}>
                {totalArticles.toLocaleString()} results
              </span>
            </div>

            <div className={styles.filters}>
              <label>
                <span>Provider</span>
                <select
                  value={filters.provider_id ?? ''}
                  onChange={(event) =>
                    updateFilter('provider_id', event.target.value || undefined)
                  }
                >
                  <option value="">All providers</option>
                  {providers.map((provider) => (
                    <option
                      key={provider.provider_id}
                      value={provider.provider_id}
                    >
                      {provider.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Language</span>
                <select
                  value={filters.language ?? ''}
                  onChange={(event) =>
                    updateFilter('language', event.target.value || undefined)
                  }
                >
                  <option value="">All languages</option>
                  <option value="en">English</option>
                  <option value="nl">Dutch</option>
                </select>
              </label>

              <label>
                <span>Scraping status</span>
                <select
                  value={filters.scrape_status ?? ''}
                  onChange={(event) =>
                    updateFilter(
                      'scrape_status',
                      (event.target.value || undefined) as
                        DashboardArticleFilters['scrape_status'] | undefined,
                    )
                  }
                >
                  <option value="">All statuses</option>
                  <option value="successful">Successful</option>
                  <option value="failed">Failed</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
            </div>

            {articleError && (
              <div className={styles.error} role="alert">
                {articleError}
              </div>
            )}

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Provider</th>
                    <th>Language</th>
                    <th>Scraped</th>
                    <th>Published</th>
                    <th>First collected</th>
                    <th>Last collected</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article: DashboardArticle) => (
                    <tr key={article.id}>
                      <td className={styles.articleCell}>
                        <a
                          href={article.canonical_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {article.title}
                        </a>
                        {article.author && (
                          <span className={styles.secondaryCell}>
                            {article.author}
                          </span>
                        )}
                      </td>
                      <td>{article.provider.name}</td>
                      <td>{article.language ?? '—'}</td>
                      <td>
                        <span
                          className={
                            article.is_scraped
                              ? styles.enabled
                              : styles.disabled
                          }
                        >
                          {article.is_scraped ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td>{formatDate(article.published_at)}</td>
                      <td>{formatDate(article.first_seen_at)}</td>
                      <td>{formatDate(article.last_seen_at)}</td>
                    </tr>
                  ))}

                  {!articlesLoading && articles.length === 0 && (
                    <tr>
                      <td colSpan={7} className={styles.emptyCell}>
                        No articles match these filters.
                      </td>
                    </tr>
                  )}

                  {articlesLoading && (
                    <tr>
                      <td colSpan={7} className={styles.emptyCell}>
                        Loading articles…
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className={styles.pagination}>
              <span className={styles.muted}>
                Page {currentPage} of {pageCount}
              </span>
              <div>
                <button
                  className={styles.pageButton}
                  type="button"
                  disabled={currentPage <= 1 || articlesLoading}
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      offset: Math.max(0, (current.offset ?? 0) - PAGE_SIZE),
                    }))
                  }
                >
                  Previous
                </button>
                <button
                  className={styles.pageButton}
                  type="button"
                  disabled={currentPage >= pageCount || articlesLoading}
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      offset: (current.offset ?? 0) + PAGE_SIZE,
                    }))
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  )
}
