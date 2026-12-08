import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from Backend.Presentation.schemas.common import ORMModel


class ProviderRead(ORMModel):
    id: uuid.UUID
    name: str
    domain: str
    country_code: str | None
    reliability_status: str
    is_enabled: bool = True


class ArticleCreate(BaseModel):
    response_code: int | None = None
    provider_id: uuid.UUID
    canonical_url: str = Field(min_length=1, examples=["https://nos.nl/artikel/123456"])
    title: str = Field(min_length=1)
    description: str | None = None
    img_url: str | None = None
    author: str | None = None
    language: str | None = Field(default=None, max_length=5)
    published_at: datetime | None = None
    last_updated_at: datetime | None = Field(
        default=None, description="Last modification reported by the publisher"
    )


class ArticleSummary(ORMModel):
    """Short version, used when an article is nested inside a story."""

    id: uuid.UUID
    title: str
    canonical_url: str
    published_at: datetime | None
    last_updated_at: datetime | None = None
    provider: ProviderRead


class ArticleRead(ORMModel):
    response_code: int | None = None
    img_url: str | None = None
    id: uuid.UUID
    provider: ProviderRead
    canonical_url: str
    title: str
    description: str | None
    content: str | None
    is_scraped: bool
    author: str | None
    language: str | None
    published_at: datetime | None
    first_seen_at: datetime
    last_seen_at: datetime
    last_updated_at: datetime | None = None
