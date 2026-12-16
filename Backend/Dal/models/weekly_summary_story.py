"""Frozen ranking counts and source text for a weekly summary."""

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from Backend.Dal.models.base import Base

if TYPE_CHECKING:
    from Backend.Dal.models.story import Story
    from Backend.Dal.models.weekly_summary import WeeklySummary


class WeeklySummaryStory(Base):
    __tablename__ = "weekly_summary_stories"
    __table_args__ = (
        UniqueConstraint("summary_id", "rank", name="uq_weekly_summary_stories_rank"),
        CheckConstraint("rank > 0", name="ck_weekly_summary_stories_rank"),
        CheckConstraint("like_count >= 0", name="ck_weekly_summary_stories_likes"),
        CheckConstraint(
            "read_complete_count >= 0", name="ck_weekly_summary_stories_reads"
        ),
        CheckConstraint(
            "popularity_score >= 0", name="ck_weekly_summary_stories_score"
        ),
        Index("ix_weekly_summary_stories_story_id", "story_id"),
    )

    summary_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("weekly_summaries.id", ondelete="CASCADE"),
        primary_key=True,
    )
    story_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("stories.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    rank: Mapped[int] = mapped_column(Integer, nullable=False)
    like_count: Mapped[int] = mapped_column(Integer, nullable=False)
    read_complete_count: Mapped[int] = mapped_column(Integer, nullable=False)
    popularity_score: Mapped[int] = mapped_column(Integer, nullable=False)
    source_title: Mapped[str] = mapped_column(Text, nullable=False)
    source_summary: Mapped[str] = mapped_column(Text, nullable=False)

    weekly_summary: Mapped["WeeklySummary"] = relationship(back_populates="stories")
    story: Mapped["Story"] = relationship()
