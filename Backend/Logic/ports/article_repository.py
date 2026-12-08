from __future__ import annotations

import uuid
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any, List
from uuid import UUID

from Backend.Logic.domain.article import Article

ArticleList = List[Article]


class ArticleRepository(ABC):
    @abstractmethod
    def get(
        self,
        article_id: uuid.UUID,
    ) -> Article | None: ...

    @abstractmethod
    def get_by_canonical_url(
        self,
        canonical_url: str,
    ) -> Article | None: ...

    @abstractmethod
    def list(
        self,
        *,
        provider_id: uuid.UUID | None = None,
        language: str | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list[Article]: ...

    @abstractmethod
    def list_random(
        self,
        *,
        limit: int = 5,
    ) -> ArticleList: ...

    @abstractmethod
    def list_unscraped(
        self,
        *,
        limit: int = 100,
    ) -> ArticleList: ...

    @abstractmethod
    def add(
        self,
        **fields: Any,
    ) -> Article: ...

    @abstractmethod
    def ingest(
        self,
        **fields: Any,
    ) -> tuple[Article, bool]: ...

    @abstractmethod
    def update(
        self,
        article: Article,
        **fields: Any,
    ) -> Article: ...

    @abstractmethod
    def delete_unlinked_older_than(
        self,
        cutoff: datetime,
    ) -> int:
        """Delete articles last seen before cutoff that no story links to.

        Returns how many were deleted.
        """
        ...

    @abstractmethod
    def get_dashboard_summary(
        self,
        *,
        since_7_days: datetime,
        since_30_days: datetime,
    ) -> dict[str, int]: ...

    @abstractmethod
    def get_provider_dashboard_stats(
        self,
        *,
        since_7_days: datetime,
        since_30_days: datetime,
    ) -> list[dict[str, Any]]: ...

    @abstractmethod
    def list_dashboard_articles(
        self,
        *,
        provider_id: uuid.UUID | None = None,
        language: str | None = None,
        scrape_status: str | None = None,
        collected_from: datetime | None = None,
        collected_to: datetime | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[Article], int]: ...

    @abstractmethod
    def get_dashboard_timeseries(
        self,
        *,
        since: datetime,
        provider_id: uuid.UUID | None = None,
    ) -> list[dict[str, Any]]: ...

    @abstractmethod
    def get_dashboard_funnel(
        self,
        *,
        since: datetime,
        provider_id: uuid.UUID | None = None,
    ) -> dict[str, int]: ...

    @abstractmethod
    def get_response_code_distribution(
        self,
        provider_id: UUID | None = None,
    ) -> list[dict[str, Any]]:
        """Return response-code counts, optionally filtered by provider."""
        ...
