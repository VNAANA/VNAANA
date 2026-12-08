import { useEffect, useState } from 'react'
import { DashboardAnalytics } from './DashboardAnalytics'
import { ResponseCodeChart } from './ResponseCodeChart'
import {
  DashboardApiError,
  getDashboardArticles,
  getProviderDashboardStats,
  getProviderOverview,
  getProviderResponseCodeDistribution,
} from './dashboardApi'
import type {
  DashboardArticle,
  ProviderDashboardStats,
  ProviderOverview as ProviderOverviewData,
  ResponseCodeDistribution,
} from './dashboardTypes'
import styles from './ProviderOverview.module.css'

type Props = {
  token: string | null
  checkingSession: boolean
  providerId: string
}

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
    if (error.status === 404) return 'This provider could not be found.'
    return error.message
  }

  return error instanceof Error ? error.message : 'Something went wrong.'
}

function redactConfiguration(value: unknown): unknown {
  const sensitiveKey =
    /password|secret|token|api[_-]?key|authorization|credential/i

  if (Array.isArray(value)) {
    return value.map(redactConfiguration)
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        sensitiveKey.test(key) ? '[REDACTED]' : redactConfiguration(item),
      ]),
    )
  }

  return value
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <section className={styles.stat}>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statValue}>{value}</p>
    </section>
  )
}

export function ProviderOverview({
  token,
  checkingSession,
  providerId,
}: Props) {
  const [overview, setOverview] = useState<ProviderOverviewData | null>(null)
  const [stats, setStats] = useState<ProviderDashboardStats | null>(null)
  const [articles, setArticles] = useState<DashboardArticle[]>([])
  const [responseCodes, setResponseCodes] = useState<
    ResponseCodeDistribution[]
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const [
          overviewResult,
          statsResult,
          articlesResult,
          responseCodesResult,
        ] = await Promise.all([
          getProviderOverview(token!, providerId),
          getProviderDashboardStats(token!),
          getDashboardArticles(token!, {
            provider_id: providerId,
            limit: 10,
            offset: 0,
          }),
          getProviderResponseCodeDistribution(token!, providerId),
        ])

        if (cancelled) return

        setOverview(overviewResult)
        setStats(
          statsResult.find((item) => item.provider_id === providerId) ?? null,
        )
        setArticles(articlesResult.items)
        setResponseCodes(responseCodesResult)
      } catch (loadError) {
        if (!cancelled) setError(errorMessage(loadError))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [providerId, token])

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
        <h1>Provider overview</h1>
        <p className={styles.message}>Please sign in to continue.</p>
      </main>
    )
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <a className={styles.backLink} href="/dashboard">
          ← Back to dashboard
        </a>
        <p className={styles.message}>Loading provider overview…</p>
      </main>
    )
  }

  if (error || !overview) {
    return (
      <main className={styles.page}>
        <a className={styles.backLink} href="/dashboard">
          ← Back to dashboard
        </a>
        <h1>Provider overview</h1>
        <p className={styles.error} role="alert">
          {error ?? 'Provider information could not be loaded.'}
        </p>
      </main>
    )
  }

  const provider = overview.provider

  return (
    <main className={styles.page}>
      <a className={styles.backLink} href="/dashboard">
        ← Back to dashboard
      </a>

      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>VNAANA · ADMIN · PROVIDER</p>
          <h1>{provider.name}</h1>
          <p className={styles.subtitle}>{provider.domain}</p>
        </div>

        <span
          className={provider.is_enabled ? styles.enabled : styles.disabled}
        >
          {provider.is_enabled ? 'Enabled' : 'Disabled'}
        </span>
      </header>

      <section className={styles.section}>
        <h2>Provider information</h2>
        <div className={styles.detailsGrid}>
          <div>
            <span className={styles.detailLabel}>Country</span>
            <p>{provider.country_code ?? '—'}</p>
          </div>
          <div>
            <span className={styles.detailLabel}>Reliability status</span>
            <p>{provider.reliability_status}</p>
          </div>
          <div>
            <span className={styles.detailLabel}>Created</span>
            <p>{formatDate(provider.created_at)}</p>
          </div>
          <div>
            <span className={styles.detailLabel}>Provider ID</span>
            <p className={styles.id}>{provider.id}</p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Collection statistics</h2>

        {stats ? (
          <>
            <div className={styles.statsGrid}>
              <Stat label="Total articles" value={stats.total_articles} />
              <Stat label="Last 7 days" value={stats.articles_last_7_days} />
              <Stat label="Last 30 days" value={stats.articles_last_30_days} />
              <Stat
                label="Scraping success rate"
                value={formatRate(stats.scraping_success_rate)}
              />
              <Stat
                label="Scraping successful"
                value={stats.scraping_successful}
              />
              <Stat label="Scraping failed" value={stats.scraping_failed} />
              <Stat label="Scraping pending" value={stats.scraping_pending} />
              <Stat
                label="Last collected"
                value={formatDate(stats.last_collected_at)}
              />
              <Stat
                label="Latest published"
                value={formatDate(stats.latest_published_at)}
              />
            </div>
            <DashboardAnalytics
              timeseries={stats.timeseries}
              funnel={stats.funnel}
            />
            <ResponseCodeChart data={responseCodes} />
          </>
        ) : (
          <p className={styles.message}>
            No collection statistics are available for this provider.
          </p>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2>Provider sources</h2>
          <span className={styles.muted}>
            {overview.sources.length} sources
          </span>
        </div>

        {overview.sources.length === 0 ? (
          <p className={styles.message}>No sources configured.</p>
        ) : (
          <div className={styles.sourceList}>
            {overview.sources.map((source) => (
              <article className={styles.source} key={source.id}>
                <div className={styles.sourceHeader}>
                  <div>
                    <h3>{source.name}</h3>
                    <p className={styles.muted}>{source.source_type}</p>
                  </div>
                  <span
                    className={
                      source.is_active ? styles.enabled : styles.disabled
                    }
                  >
                    {source.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <dl className={styles.sourceDetails}>
                  <div>
                    <dt>Feed URL</dt>
                    <dd>
                      {source.url ? (
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.url}
                        </a>
                      ) : (
                        'Not configured'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Polling interval</dt>
                    <dd>{source.poll_interval_minutes} minutes</dd>
                  </div>
                  <div>
                    <dt>Source ID</dt>
                    <dd className={styles.id}>{source.id}</dd>
                  </div>
                </dl>

                <details className={styles.configuration}>
                  <summary>Source configuration</summary>
                  <pre>
                    {JSON.stringify(
                      redactConfiguration(source.configuration),
                      null,
                      2,
                    )}
                  </pre>
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2>Recent articles</h2>
          <span className={styles.muted}>Latest 10</span>
        </div>

        {articles.length === 0 ? (
          <p className={styles.message}>
            No articles have been collected for this provider.
          </p>
        ) : (
          <div className={styles.articleList}>
            {articles.map((article) => (
              <article className={styles.article} key={article.id}>
                <div>
                  <a
                    href={article.canonical_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {article.title}
                  </a>
                  <p className={styles.muted}>
                    Published: {formatDate(article.published_at)}
                    {' · '}
                    Collected: {formatDate(article.first_seen_at)}
                  </p>
                </div>
                <span
                  className={
                    article.is_scraped ? styles.enabled : styles.disabled
                  }
                >
                  {article.is_scraped ? 'Scraped' : 'Not scraped'}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
