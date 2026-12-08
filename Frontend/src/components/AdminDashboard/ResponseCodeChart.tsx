import styles from './ResponseCodeChart.module.css'
import type { ResponseCodeDistribution } from './dashboardTypes'

type Props = {
  data: ResponseCodeDistribution[]
}

function getResponseCodeColor(responseCode: number | null) {
  if (responseCode === null) return '#D1D5DB'

  if (responseCode >= 200 && responseCode < 300) return '#16A34A'
  if (responseCode >= 300 && responseCode < 400) return '#EAB308'
  if (responseCode >= 400 && responseCode < 500) return '#F97316'
  if (responseCode >= 500 && responseCode < 600) return '#DC2626'

  return '#9CA3AF'
}

function formatNumber(value: number) {
  return value.toLocaleString()
}

function getLabel(responseCode: number | null) {
  return responseCode === null ? 'Unknown' : String(responseCode)
}

function describeCode(responseCode: number | null) {
  return responseCode === null
    ? 'Unknown response code'
    : `HTTP ${responseCode}`
}

export function ResponseCodeChart({ data }: Props) {
  const entries = data
    .filter((item) => item.article_count > 0)
    .sort((a, b) => {
      if (a.response_code === null) return 1
      if (b.response_code === null) return -1
      return a.response_code - b.response_code
    })

  const total = entries.reduce((sum, item) => sum + item.article_count, 0)

  const radius = 82
  const center = 100

  let currentAngle = -Math.PI / 2

  const slices = entries.map((item) => {
    const percentage = item.article_count / total
    const startAngle = currentAngle
    const endAngle = startAngle + percentage * Math.PI * 2

    currentAngle = endAngle

    const startX = center + radius * Math.cos(startAngle)
    const startY = center + radius * Math.sin(startAngle)
    const endX = center + radius * Math.cos(endAngle)
    const endY = center + radius * Math.sin(endAngle)
    const largeArc = percentage > 0.5 ? 1 : 0

    const path =
      entries.length === 1
        ? undefined
        : [
            `M ${center} ${center}`,
            `L ${startX} ${startY}`,
            `A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY}`,
            'Z',
          ].join(' ')

    return {
      ...item,
      color: getResponseCodeColor(item.response_code),
      path,
      percentage,
    }
  })

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>
        <div>
          <h3>HTTP response codes</h3>
          <p>Distribution of recorded article response codes</p>
        </div>
        <span className={styles.total}>{formatNumber(total)} articles</span>
      </div>

      {entries.length === 0 ? (
        <p className={styles.empty}>No response-code data available.</p>
      ) : (
        <div className={styles.content}>
          <div className={styles.chartWrap}>
            <svg
              className={styles.chart}
              viewBox="0 0 200 200"
              role="img"
              aria-label={`Distribution of HTTP response codes across ${formatNumber(total)} articles`}
            >
              {slices.map((slice) => (
                <path
                  key={getLabel(slice.response_code)}
                  d={
                    slice.path ??
                    `M ${center} ${center - radius} A ${radius} ${radius} 0 1 1 ${center - 0.01} ${center - radius} Z`
                  }
                  fill={slice.color}
                >
                  <title>
                    {describeCode(slice.response_code)}:{' '}
                    {formatNumber(slice.article_count)} articles (
                    {(slice.percentage * 100).toFixed(1)}%)
                  </title>
                </path>
              ))}
            </svg>

            <div className={styles.centerLabel}>
              <strong>{formatNumber(total)}</strong>
              <span>Articles</span>
            </div>
          </div>

          <ul className={styles.legend}>
            {slices.map((slice) => (
              <li key={getLabel(slice.response_code)}>
                <span
                  className={styles.swatch}
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className={styles.code}>
                  {getLabel(slice.response_code)}
                </span>
                <span className={styles.count}>
                  {formatNumber(slice.article_count)}
                </span>
                <span className={styles.percentage}>
                  {(slice.percentage * 100).toFixed(1)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
