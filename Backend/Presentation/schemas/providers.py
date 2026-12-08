import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ProviderStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_enabled: bool


class ProviderOverviewProviderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    domain: str
    country_code: str | None
    reliability_status: str
    created_at: datetime
    is_enabled: bool


class ProviderSourceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    provider_id: uuid.UUID
    name: str
    source_type: str
    url: str
    poll_interval_minutes: int
    is_active: bool
    configuration: dict[str, Any]


class ProviderOverviewRead(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: ProviderOverviewProviderRead
    sources: list[ProviderSourceRead]
