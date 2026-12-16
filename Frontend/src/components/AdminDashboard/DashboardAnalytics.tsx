import type {
  DashboardFunnel,
  DashboardTimeSeriesPoint,
} from './dashboardTypes'
import styles from './DashboardAnalytics.module.css'

type Props = {
  timeseries: DashboardTimeSeriesPoint[]
  funnel: DashboardFunnel
}

function formatNumber(value: number) {
  return value.toLocaleString()
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)

  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function DashboardAnalytics({ timeseries, funnel }: Props) {
  const chartWidth = 760
  const chartHeight = 260
  const paddingLeft = 52
  const paddingRight = 52
  const paddingTop = 24
  const paddingBottom = 42

  const plotWidth = chartWidth - paddingLeft - paddingRight
  const plotHeight = chartHeight - paddingTop - paddingBottom

  const maxArticles = Math.max(
    1,
    ...timeseries.map((point) => point.articles_found),
  )

  const x = (index: number) =>
    paddingLeft +
    (timeseries.length <= 1
      ? plotWidth / 2
      : (index / (timeseries.length - 1)) * plotWidth)

  const yArticles = (value: number) =>
    paddingTop + plotHeight - (value / maxArticles) * plotHeight

  const yRate = (value: number) =>
    paddingTop + plotHeight - (value / 100) * plotHeight

  const articlePath = timeseries
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${x(index)} ${yArticles(point.articles_found)}`,
    )
    .join(' ')

  const ratePoints = timeseries.filter((point) => point.success_rate !== null)

  const ratePath = ratePoints
    .map((point, index) => {
      const originalIndex = timeseries.indexOf(point)

      return `${index === 0 ? 'M' : 'L'} ${x(originalIndex)} ${yRate(point.success_rate!)}`
    })
    .join(' ')

  const maxFunnel = Math.max(
    1,
    funnel.articles_found,
    funnel.pages_accessible,
    funnel.content_retrieved,
  )

  const funnelStages = [
    {
      label: 'Articles found',
      value: funnel.articles_found,
      className: styles.found,
    },
    {
      label: 'Pages accessible',
      value: funnel.pages_accessible,
      className: styles.accessible,
    },
    {
      label: 'Content retrieved',
      value: funnel.content_retrieved,
      className: styles.retrieved,
    },
  ]

  return (
    <div className={styles.analyticsGrid}>
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h3>Scraping activity</h3>
            <p>Articles discovered and content scraping success rate</p>
          </div>
          <span className={styles.period}>Last 30 days</span>
        </div>

        <div className={styles.legend}>
          <span>
            <i className={styles.articleLegend} />
            Articles discovered
          </span>
          <span>
            <i className={styles.rateLegend} />
            Success rate
          </span>
        </div>

        {timeseries.length === 0 ? (
          <p className={styles.empty}>No time-series data available.</p>
        ) : (
          <div className={styles.chartWrap}>
            <svg
              className={styles.chart}
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Daily articles discovered and scraping success rate over the last 30 days"
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = yRate(tick)

                return (
                  <g key={tick}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={chartWidth - paddingRight}
                      y2={y}
                      className={styles.gridLine}
                    />
                    <text
                      x={paddingLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className={styles.axisLabel}
                    >
                      {Math.round((maxArticles * tick) / 100)}
                    </text>
                    <text
                      x={chartWidth - paddingRight + 10}
                      y={y + 4}
                      textAnchor="start"
                      className={styles.axisLabel}
                    >
                      {tick}%
                    </text>
                  </g>
                )
              })}

              {timeseries.length > 0 && (
                <>
                  <path d={articlePath} className={styles.articleLine} />
                  {timeseries.map((point, index) => (
                    <circle
                      key={`articles-${point.date}`}
                      cx={x(index)}
                      cy={yArticles(point.articles_found)}
                      r="3"
                      className={styles.articlePoint}
                    >
                      <title>
                        {formatDate(point.date)}:{' '}
                        {formatNumber(point.articles_found)} articles
                      </title>
                    </circle>
                  ))}

                  {ratePath && (
                    <path d={ratePath} className={styles.rateLine} />
                  )}

                  {ratePoints.map((point) => {
                    const index = timeseries.indexOf(point)

                    return (
                      <circle
                        key={`rate-${point.date}`}
                        cx={x(index)}
                        cy={yRate(point.success_rate!)}
                        r="3"
                        className={styles.ratePoint}
                      >
                        <title>
                          {formatDate(point.date)}: {point.success_rate}%
                          success
                        </title>
                      </circle>
                    )
                  })}

                  {[
                    0,
                    Math.floor((timeseries.length - 1) / 2),
                    timeseries.length - 1,
                  ]
                    .filter(
                      (value, index, array) => array.indexOf(value) === index,
                    )
                    .map((index) => (
                      <text
                        key={timeseries[index].date}
                        x={x(index)}
                        y={chartHeight - 12}
                        textAnchor="middle"
                        className={styles.axisLabel}
                      >
                        {formatDate(timeseries[index].date)}
                      </text>
                    ))}
                </>
              )}
            </svg>
          </div>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h3>Article scraping funnel</h3>
            <p>Articles discovered from 8 December 2026 onwards</p>
          </div>
        </div>

        <div className={styles.funnel}>
          {funnelStages.map((stage, index) => {
            const percentage = (stage.value / maxFunnel) * 100

            return (
              <div className={styles.funnelStage} key={stage.label}>
                <div className={styles.funnelStageHeading}>
                  <span>
                    {index + 1}. {stage.label}
                  </span>
                  <strong>{formatNumber(stage.value)}</strong>
                </div>

                <div className={styles.funnelTrack}>
                  <div
                    className={`${styles.funnelBar} ${stage.className}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                {index < funnelStages.length - 1 && (
                  <div className={styles.funnelArrow} aria-hidden="true">
                    →
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <p className={styles.funnelNote}>
          HTTP accessibility is based on recorded 2xx response codes. Content
          retrieved means non-empty extracted article content.
        </p>
      </section>
    </div>
  )
}
