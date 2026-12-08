from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from Backend.Logic.ports.article_repository import ArticleRepository


class DashboardService:
    def __init__(self, articles: ArticleRepository):
        self.articles = articles

    def _get_analytics(
        self,
        *,
        since: datetime,
        provider_id: UUID | None = None,
    ) -> dict[str, Any]:
        return {
            "timeseries": self.articles.get_dashboard_timeseries(
                since=since,
                provider_id=provider_id,
            ),
            "funnel": self.articles.get_dashboard_funnel(
                since=since,
                provider_id=provider_id,
            ),
        }

    def get_response_code_distribution(
        self,
        provider_id: UUID | None = None,
    ) -> list[dict[str, Any]]:
        return self.articles.get_response_code_distribution(provider_id)

    @staticmethod
    def _success_rate(successful: int, failed: int) -> float | None:
        completed = successful + failed

        if completed == 0:
            return None

        return round(successful / completed * 100, 2)

    def get_summary(self) -> dict[str, Any]:
        now = datetime.now(timezone.utc)

        stats = self.articles.get_dashboard_summary(
            since_7_days=now - timedelta(days=7),
            since_30_days=now - timedelta(days=30),
        )

        analytics = self._get_analytics(
            since=now - timedelta(days=30),
        )

        successful = stats["scraping_successful"]
        failed = stats["scraping_failed"]

        return {
            **stats,
            "scraping_success_rate": self._success_rate(successful, failed),
            **analytics,
        }

    def get_provider_stats(self) -> list[dict[str, Any]]:
        now = datetime.now(timezone.utc)

        providers = self.articles.get_provider_dashboard_stats(
            since_7_days=now - timedelta(days=7),
            since_30_days=now - timedelta(days=30),
        )

        result = []

        for provider in providers:
            successful = provider["scraping_successful"]
            failed = provider["scraping_failed"]

            analytics = self._get_analytics(
                since=now - timedelta(days=30),
                provider_id=provider["provider_id"],
            )

            result.append(
                {
                    **provider,
                    "scraping_success_rate": self._success_rate(
                        successful,
                        failed,
                    ),
                    **analytics,
                }
            )

        return result

    def get_articles(
        self,
        *,
        provider_id: UUID | None = None,
        language: str | None = None,
        scrape_status: str | None = None,
        collected_from: datetime | None = None,
        collected_to: datetime | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> dict[str, Any]:
        articles, total = self.articles.list_dashboard_articles(
            provider_id=provider_id,
            language=language,
            scrape_status=scrape_status,
            collected_from=collected_from,
            collected_to=collected_to,
            limit=limit,
            offset=offset,
        )

        return {
            "items": articles,
            "total": total,
            "limit": limit,
            "offset": offset,
        }


def get_response_code_distribution(self) -> list[dict[str, Any]]:
    return self.articles.get_response_code_distribution()
