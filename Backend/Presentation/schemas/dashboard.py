import uuid
from datetime import date, datetime

from pydantic import BaseModel

from Backend.Presentation.schemas.articles import ArticleRead


class DashboardTimeSeriesPoint(BaseModel):
    date: date
    articles_found: int
    pages_accessible: int
    content_retrieved: int
    scraping_attempts: int
    success_rate: float | None


class DashboardFunnel(BaseModel):
    articles_found: int
    pages_accessible: int
    content_retrieved: int


class DashboardSummary(BaseModel):
    total_providers: int
    enabled_providers: int
    disabled_providers: int

    total_articles: int
    articles_last_7_days: int
    articles_last_30_days: int

    scraping_successful: int
    scraping_failed: int
    scraping_pending: int
    scraping_success_rate: float | None

    timeseries: list[DashboardTimeSeriesPoint]
    funnel: DashboardFunnel


class ProviderDashboardStats(BaseModel):
    provider_id: uuid.UUID
    name: str
    domain: str
    is_enabled: bool

    total_articles: int
    articles_last_7_days: int
    articles_last_30_days: int

    scraping_successful: int
    scraping_failed: int
    scraping_pending: int
    scraping_success_rate: float | None

    last_collected_at: datetime | None
    latest_published_at: datetime | None

    timeseries: list[DashboardTimeSeriesPoint]
    funnel: DashboardFunnel


class DashboardArticleList(BaseModel):
    items: list[ArticleRead]
    total: int
    limit: int
    offset: int


class ResponseCodeDistribution(BaseModel):
    response_code: int | None
    article_count: int
