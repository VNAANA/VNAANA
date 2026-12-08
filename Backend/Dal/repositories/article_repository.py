import uuid
from datetime import datetime, timezone
from typing import Any, List
from uuid import UUID

from sqlalchemy import (
    and_,
    case,
    delete,
    exists,
    func,
    or_,
    select,
)
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from Backend.Dal.models import (
    Article as ArticleModel,
)
from Backend.Dal.models import (
    Provider as ProviderModel,
)
from Backend.Dal.models import (
    StoryArticle as StoryArticleModel,
)
from Backend.Logic.domain.article import Article, ArticleProvider
from Backend.Logic.ports.article_repository import (
    ArticleRepository as ArticleRepositoryPort,
)

ArticleList = List[Article]


class ArticleRepository(ArticleRepositoryPort):
    def __init__(self, db: Session):
        self.db = db

    @staticmethod
    def _scraping_conditions():
        content_available = and_(
            ArticleModel.content.is_not(None),
            func.trim(ArticleModel.content) != "",
        )

        scraping_success = and_(
            ArticleModel.is_scraped.is_(True),
            content_available,
        )

        scraping_failed = and_(
            ArticleModel.is_scraped.is_(True),
            or_(
                ArticleModel.content.is_(None),
                func.trim(ArticleModel.content) == "",
            ),
        )

        scraping_pending = ArticleModel.is_scraped.is_(False)

        return scraping_success, scraping_failed, scraping_pending

    def get_dashboard_summary(
        self,
        *,
        since_7_days: datetime,
        since_30_days: datetime,
    ) -> dict[str, int]:
        success, failed, pending = self._scraping_conditions()

        article_stats = self.db.execute(
            select(
                func.count(ArticleModel.id).label("total_articles"),
                func.count(case((ArticleModel.first_seen_at >= since_7_days, 1))).label(
                    "articles_last_7_days"
                ),
                func.count(
                    case((ArticleModel.first_seen_at >= since_30_days, 1))
                ).label("articles_last_30_days"),
                func.count(case((success, 1))).label("scraping_successful"),
                func.count(case((failed, 1))).label("scraping_failed"),
                func.count(case((pending, 1))).label("scraping_pending"),
            )
        ).one()

        provider_stats = self.db.execute(
            select(
                func.count(ProviderModel.id).label("total_providers"),
                func.count(case((ProviderModel.is_enabled.is_(True), 1))).label(
                    "enabled_providers"
                ),
                func.count(case((ProviderModel.is_enabled.is_(False), 1))).label(
                    "disabled_providers"
                ),
            )
        ).one()

        return {
            **article_stats._mapping,
            **provider_stats._mapping,
        }

    def get_response_code_distribution(
        self,
        provider_id: UUID | None = None,
    ) -> List[dict[str, Any]]:
        stmt = select(
            ArticleModel.response_code.label("response_code"),
            func.count(ArticleModel.id).label("article_count"),
        )

        if provider_id is not None:
            stmt = stmt.where(ArticleModel.provider_id == provider_id)

        stmt = stmt.group_by(ArticleModel.response_code).order_by(
            ArticleModel.response_code.asc().nulls_last()
        )

        return [dict(row) for row in self.db.execute(stmt).mappings().all()]

    def get_provider_dashboard_stats(
        self,
        *,
        since_7_days: datetime,
        since_30_days: datetime,
    ) -> list[dict[str, Any]]:
        success, failed, pending = self._scraping_conditions()

        stmt = (
            select(
                ProviderModel.id.label("provider_id"),
                ProviderModel.name.label("name"),
                ProviderModel.domain.label("domain"),
                ProviderModel.is_enabled.label("is_enabled"),
                func.count(ArticleModel.id).label("total_articles"),
                func.count(case((ArticleModel.first_seen_at >= since_7_days, 1))).label(
                    "articles_last_7_days"
                ),
                func.count(
                    case((ArticleModel.first_seen_at >= since_30_days, 1))
                ).label("articles_last_30_days"),
                func.count(case((success, 1))).label("scraping_successful"),
                func.count(case((failed, 1))).label("scraping_failed"),
                func.count(case((pending, 1))).label("scraping_pending"),
                func.max(ArticleModel.first_seen_at).label("last_collected_at"),
                func.max(ArticleModel.published_at).label("latest_published_at"),
            )
            .outerjoin(
                ArticleModel,
                ArticleModel.provider_id == ProviderModel.id,
            )
            .group_by(ProviderModel.id)
            .order_by(ProviderModel.name)
        )

        return [dict(row) for row in self.db.execute(stmt).mappings().all()]

    def get_dashboard_timeseries(
        self,
        *,
        since: datetime,
        provider_id: uuid.UUID | None = None,
    ) -> list[dict[str, Any]]:
        success, _, _ = self._scraping_conditions()

        accessible = and_(
            ArticleModel.response_code >= 200,
            ArticleModel.response_code < 300,
        )

        date_column = func.date(ArticleModel.first_seen_at)

        stmt = select(
            date_column.label("date"),
            func.count(ArticleModel.id).label("articles_found"),
            func.count(case((accessible, 1))).label("pages_accessible"),
            func.count(case((success, 1))).label("content_retrieved"),
            func.count(case((ArticleModel.is_scraped.is_(True), 1))).label(
                "scraping_attempts"
            ),
        ).where(ArticleModel.first_seen_at >= since)

        if provider_id is not None:
            stmt = stmt.where(ArticleModel.provider_id == provider_id)

        stmt = stmt.group_by(date_column).order_by(date_column)

        rows = self.db.execute(stmt).mappings().all()

        result = []

        for row in rows:
            attempts = row["scraping_attempts"]
            retrieved = row["content_retrieved"]

            result.append(
                {
                    **dict(row),
                    "success_rate": (
                        round(retrieved / attempts * 100, 2) if attempts > 0 else None
                    ),
                }
            )

        return result

    def get_dashboard_funnel(
        self,
        *,
        since: datetime,
        provider_id: uuid.UUID | None = None,
    ) -> dict[str, int]:
        success, _, _ = self._scraping_conditions()

        accessible = and_(
            ArticleModel.response_code >= 200,
            ArticleModel.response_code < 300,
        )

        stmt = select(
            func.count(ArticleModel.id).label("articles_found"),
            func.count(case((accessible, 1))).label("pages_accessible"),
            func.count(case((success, 1))).label("content_retrieved"),
        ).where(
            ArticleModel.first_seen_at
            >= max(
                since,
                datetime(2026, 12, 8, tzinfo=timezone.utc),
            )
        )

        if provider_id is not None:
            stmt = stmt.where(ArticleModel.provider_id == provider_id)

        row = self.db.execute(stmt).one()

        return dict(row._mapping)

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
    ) -> tuple[list[Article], int]:

        success, failed, pending = self._scraping_conditions()

        filters = []

        if provider_id is not None:
            filters.append(ArticleModel.provider_id == provider_id)

        if language is not None:
            filters.append(ArticleModel.language == language)

        if collected_from is not None:
            filters.append(ArticleModel.first_seen_at >= collected_from)

        if collected_to is not None:
            filters.append(ArticleModel.first_seen_at <= collected_to)

        if scrape_status == "successful":
            filters.append(success)
        elif scrape_status == "failed":
            filters.append(failed)
        elif scrape_status == "pending":
            filters.append(pending)

        count_stmt = select(func.count()).select_from(ArticleModel).where(*filters)

        total = self.db.scalar(count_stmt) or 0

        stmt = (
            select(ArticleModel)
            .where(*filters)
            .order_by(ArticleModel.first_seen_at.desc())
            .limit(limit)
            .offset(offset)
        )

        article_models = self.db.scalars(stmt).all()

        return (
            [self._to_domain(article) for article in article_models],
            total,
        )

    @staticmethod
    def _to_domain(article_model: ArticleModel) -> Article:
        provider = article_model.provider

        return Article(
            id=article_model.id,
            provider_id=article_model.provider_id,
            provider=ArticleProvider(
                id=provider.id,
                name=provider.name,
                domain=provider.domain,
                country_code=provider.country_code,
                reliability_status=provider.reliability_status,
                is_enabled=provider.is_enabled,
            ),
            canonical_url=article_model.canonical_url,
            img_url=article_model.img_url,
            title=article_model.title,
            description=article_model.description,
            content=article_model.content,
            response_code=article_model.response_code,
            is_scraped=article_model.is_scraped,
            author=article_model.author,
            language=article_model.language,
            published_at=article_model.published_at,
            last_updated_at=article_model.last_updated_at,
            first_seen_at=article_model.first_seen_at,
            last_seen_at=article_model.last_seen_at,
        )

    def get(self, article_id: uuid.UUID) -> Article | None:
        article_model = self.db.get(ArticleModel, article_id)

        if article_model is None:
            return None

        return self._to_domain(article_model)

    def get_by_canonical_url(
        self,
        canonical_url: str,
    ) -> Article | None:
        stmt = select(ArticleModel).where(ArticleModel.canonical_url == canonical_url)

        article_model = self.db.scalars(stmt).first()

        if article_model is None:
            return None

        return self._to_domain(article_model)

    def list(
        self,
        *,
        provider_id: uuid.UUID | None = None,
        language: str | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> List[Article]:
        stmt = select(ArticleModel)

        if provider_id is not None:
            stmt = stmt.where(ArticleModel.provider_id == provider_id)

        if language is not None:
            stmt = stmt.where(ArticleModel.language == language)

        stmt = (
            stmt.order_by(
                ArticleModel.published_at.desc().nulls_last(),
                ArticleModel.first_seen_at.desc(),
            )
            .limit(limit)
            .offset(offset)
        )

        article_models = self.db.scalars(stmt)

        return [self._to_domain(article_model) for article_model in article_models]

    def add(self, **fields: Any) -> Article:
        article_model = ArticleModel(**fields)

        self.db.add(article_model)
        self.db.flush()

        return self._to_domain(article_model)

    def ingest(self, **fields: Any) -> tuple[Article, bool]:
        """Atomically insert or refresh an article by canonical URL.

        A conflicting insert keeps the existing id and first_seen_at.
        The caller owns the transaction and commit.

        Returns:
            tuple[Article, bool]:
                The domain article and whether it was newly created.
        """
        candidate_id = uuid.uuid4()

        # IMPORTANT:
        # SQLAlchemy operations use the DAL model, not the domain model.
        stmt = insert(ArticleModel).values(**{**fields, "id": candidate_id})

        refresh_fields = (
            "provider_id",
            "title",
            "description",
            "img_url",
            "response_code",
            "author",
            "language",
            "published_at",
        )

        changes = {
            key: stmt.excluded[key]
            for key in refresh_fields
            if fields.get(key) is not None
        }

        changes["last_seen_at"] = func.now()
        if fields.get("last_updated_at") is not None:
            stored = ArticleModel.last_updated_at
            incoming = stmt.excluded.last_updated_at
            changes["last_updated_at"] = case(
                (stored.is_(None), incoming),
                (incoming > stored, incoming),
                else_=stored,
            )

        stmt = stmt.on_conflict_do_update(
            index_elements=[ArticleModel.canonical_url],
            set_=changes,
        ).returning(ArticleModel)

        article_model = self.db.scalars(
            stmt,
            execution_options={"populate_existing": True},
        ).one()

        article = self._to_domain(article_model)

        return article, article_model.id == candidate_id

    def list_random(
        self,
        *,
        limit: int = 5,
    ) -> ArticleList:
        """Return a random sample of articles that have a title and description."""
        stmt = (
            select(ArticleModel)
            .where(
                func.trim(ArticleModel.title) != "",
                func.trim(ArticleModel.description) != "",
            )
            .order_by(func.random())
            .limit(limit)
        )

        article_models = self.db.scalars(stmt)

        return [self._to_domain(article_model) for article_model in article_models]

    def list_unscraped(
        self,
        *,
        limit: int = 100,
    ) -> ArticleList:
        """Return articles that have not yet been scraped."""
        stmt = (
            select(ArticleModel)
            .where(ArticleModel.is_scraped.is_(False))
            .order_by(ArticleModel.first_seen_at.asc())
            .limit(limit)
        )

        article_models = self.db.scalars(stmt)

        return [self._to_domain(article_model) for article_model in article_models]

    def update(
        self,
        article: Article,
        **fields: Any,
    ) -> Article:
        # Input/output at the repository boundary is the domain model.
        # Database lookup uses the DAL model.
        article_model = self.db.get(ArticleModel, article.id)

        if article_model is None:
            raise ValueError(f"Article {article.id} not found")

        for key, value in fields.items():
            setattr(article_model, key, value)

        self.db.flush()

        return self._to_domain(article_model)

    def delete_unlinked_older_than(
        self,
        cutoff: datetime,
    ) -> int:
        linked_to_a_story = exists().where(
            StoryArticleModel.article_id == ArticleModel.id
        )

        # Engagement events keep their row, with article_id set to NULL
        # by the database (ON DELETE SET NULL).
        result = self.db.execute(
            delete(ArticleModel)
            .where(
                ArticleModel.last_seen_at < cutoff,
                ~linked_to_a_story,
            )
            .execution_options(synchronize_session=False)
        )

        return result.rowcount
