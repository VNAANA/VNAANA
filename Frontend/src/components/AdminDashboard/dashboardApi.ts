import { apiUrl } from '../../utils/api'
import type {
  DashboardArticleFilters,
  DashboardArticleList,
  DashboardSummary,
  ProviderDashboardStats,
  ProviderOverview,
  ResponseCodeDistribution,
} from './dashboardTypes'

export class DashboardApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'DashboardApiError'
    this.status = status
  }
}

export function getResponseCodeDistribution(token: string) {
  return dashboardRequest<ResponseCodeDistribution[]>(
    '/admin/dashboard/response-codes',
    token,
  )
}

export function getProviderOverview(token: string, providerId: string) {
  return dashboardRequest<ProviderOverview>(
    `/admin/providers/${encodeURIComponent(providerId)}/overview`,
    token,
  )
}

async function dashboardRequest<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`

    try {
      const body = (await response.json()) as {
        detail?: string
        message?: string
      }
      message = body.detail ?? body.message ?? message
    } catch {
      // Keep the HTTP status message if the response isn't JSON.
    }

    throw new DashboardApiError(response.status, message)
  }

  return response.json() as Promise<T>
}

export function getDashboardSummary(token: string) {
  return dashboardRequest<DashboardSummary>('/admin/dashboard/summary', token)
}

export function getProviderDashboardStats(token: string) {
  return dashboardRequest<ProviderDashboardStats[]>(
    '/admin/dashboard/providers',
    token,
  )
}

export function getProviderResponseCodeDistribution(
  token: string,
  providerId: string,
) {
  const params = new URLSearchParams({ provider_id: providerId })

  return dashboardRequest<ResponseCodeDistribution[]>(
    `/admin/dashboard/response-codes?${params.toString()}`,
    token,
  )
}

export function getDashboardArticles(
  token: string,
  filters: DashboardArticleFilters = {},
) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value))
    }
  })

  const query = params.toString()
  const path = `/admin/dashboard/articles${query ? `?${query}` : ''}`

  return dashboardRequest<DashboardArticleList>(path, token)
}

export function updateProviderStatus(
  token: string,
  providerId: string,
  isEnabled: boolean,
) {
  return dashboardRequest<unknown>(
    `/admin/providers/${encodeURIComponent(providerId)}/status`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({ is_enabled: isEnabled }),
    },
  )
}
