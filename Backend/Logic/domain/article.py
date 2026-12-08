import uuid
from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class RawArticle:
    title: str
    url: str
    description: str | None
    author: str | None
    language: str | None
    published_at: datetime | None
    provider_id: uuid.UUID
    last_updated_at: datetime | None = None
    img_url: str | None = None


@dataclass
class ArticleProvider:
    id: uuid.UUID
    name: str
    domain: str
    country_code: str | None
    reliability_status: str
    is_enabled: bool = True


@dataclass
class Article:
    id: uuid.UUID
    provider_id: uuid.UUID
    provider: ArticleProvider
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
    response_code: int | None = None
    last_updated_at: datetime | None = None

    img_url: str | None = None
