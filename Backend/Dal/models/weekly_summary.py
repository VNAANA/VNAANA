"""A weekly briefing and the scoring rules used to select its sources."""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import CheckConstraint, DateTime, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from Backend.Dal.models.base import Base

if TYPE_CHECKING:
    from Backend.Dal.models.weekly_summary_story import WeeklySummaryStory


class WeeklySummary(Base):
    __tablename__ = "weekly_summaries"
    __table_args__ = (
        UniqueConstraint(
            "week_start", "language", name="uq_weekly_summaries_week_language"
        ),
        CheckConstraint("week_end > week_start", name="ck_weekly_summaries_period"),
        CheckConstraint(
            "status IN ('draft', 'published', 'failed')",
            name="ck_weekly_summaries_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    # Inclusive start and exclusive cutoff, calculated in Europe/Amsterdam.
    week_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    week_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    language: Mapped[str] = mapped_column(String(5), nullable=False)
    title: Mapped[str | None] = mapped_column(Text)
    summary: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(
        String, nullable=False, default="draft", server_default="draft"
    )
    # Explicit snapshot of weights, timezone and selection policy, not live settings.
    scoring_config: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    stories: Mapped[list["WeeklySummaryStory"]] = relationship(
        back_populates="weekly_summary",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
