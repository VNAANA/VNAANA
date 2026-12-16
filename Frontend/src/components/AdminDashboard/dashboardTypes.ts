export type DashboardTimeSeriesPoint = {
  date: string
  articles_found: number
  pages_accessible: number
  content_retrieved: number
  scraping_attempts: number
  success_rate: number | null
}

export type DashboardFunnel = {
  articles_found: number
  pages_accessible: number
  content_retrieved: number
}

export type DashboardSummary = {
  total_providers: number
  enabled_providers: number
  disabled_providers: number
  total_articles: number
  articles_last_7_days: number
  articles_last_30_days: number
  scraping_successful: number
  scraping_failed: number
  scraping_pending: number
  scraping_success_rate: number | null
  timeseries: DashboardTimeSeriesPoint[]
  funnel: DashboardFunnel
}

export type ProviderDashboardStats = {
  provider_id: string
  name: string
  domain: string
  is_enabled: boolean
  total_articles: number
  articles_last_7_days: number
  articles_last_30_days: number
  scraping_successful: number
  scraping_failed: number
  scraping_pending: number
  scraping_success_rate: number | null
  last_collected_at: string | null
  latest_published_at: string | null
  timeseries: DashboardTimeSeriesPoint[]
  funnel: DashboardFunnel
}

export type DashboardProvider = {
  id: string
  name: string
  domain: string
  country_code: string | null
  reliability_status: string
  is_enabled: boolean
}

export type ResponseCodeDistribution = {
  response_code: number | null
  article_count: number
}

export type DashboardArticle = {
  id: string
  img_url: string | null
  provider: DashboardProvider
  canonical_url: string
  title: string
  description: string | null
  content: string | null
  is_scraped: boolean
  author: string | null
  language: string | null
  published_at: string | null
  first_seen_at: string
  last_seen_at: string
  last_updated_at: string | null
}

export type DashboardArticleList = {
  items: DashboardArticle[]
  total: number
  limit: number
  offset: number
}

export type DashboardArticleFilters = {
  provider_id?: string
  language?: string
  scrape_status?: 'successful' | 'failed' | 'pending'
  collected_from?: string
  collected_to?: string
  limit?: number

  offset?: number
}

export type ProviderOverviewProvider = {
  id: string
  name: string
  domain: string
  country_code: string | null
  reliability_status: string
  created_at: string
  is_enabled: boolean
}

export type ProviderSource = {
  id: string
  provider_id: string
  name: string
  source_type: string
  url: string
  poll_interval_minutes: number
  is_active: boolean
  configuration: Record<string, unknown>
}

export type ProviderOverview = {
  provider: ProviderOverviewProvider
  sources: ProviderSource[]
}
