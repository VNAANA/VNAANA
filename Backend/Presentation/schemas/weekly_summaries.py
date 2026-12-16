from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class WeeklySummaryRead(BaseModel):
    id: UUID
    week_start: datetime
    week_end: datetime
    language: str
    title: str | None
    summary: str | None
    published_at: datetime | None


class WeeklySummaryStoryRead(BaseModel):
    story_id: UUID
    rank: int
    source_title: str


class WeeklySummaryDetailRead(WeeklySummaryRead):
    stories: list[WeeklySummaryStoryRead]
