import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from Backend.Presentation.schemas.articles import ArticleRead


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


class DashboardArticleList(BaseModel):
    items: list[ArticleRead]
    total: int
    limit: int
    offset: int