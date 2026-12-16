"""Read weekly candidates and persist a frozen selection in the caller's transaction."""

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import selectinload

from Backend.Dal.models import (
    Article,
    EngagementEvent,
    Story,
    StoryArticle,
    StoryStatus,
    StoryTag,
    Tag,
    User,
    WeeklySummary,
    WeeklySummaryStory,
)


class WeeklySummaryRepository:
    def __init__(self, db):
        self.db = db

    @staticmethod
    def _read(row):
        return {
            name: getattr(row, name)
            for name in (
                "id",
                "week_start",
                "week_end",
                "language",
                "title",
                "summary",
                "published_at",
            )
        }

    def list_published(self, *, language=None, limit=20, offset=0):
        stmt = select(WeeklySummary).where(WeeklySummary.status == "published")
        if language is not None:
            stmt = stmt.where(WeeklySummary.language == language)
        stmt = (
            stmt.order_by(WeeklySummary.week_start.desc(), WeeklySummary.id)
            .limit(limit)
            .offset(offset)
        )
        return [self._read(row) for row in self.db.scalars(stmt)]

    def get_published(self, summary_id):
        row = self.db.scalar(
            select(WeeklySummary)
            .where(WeeklySummary.id == summary_id, WeeklySummary.status == "published")
            .options(selectinload(WeeklySummary.stories))
        )
        if row is None:
            return None
        return dict(
            self._read(row),
            stories=[
                {
                    "story_id": link.story_id,
                    "rank": link.rank,
                    "source_title": link.source_title,
                }
                for link in sorted(row.stories, key=lambda link: link.rank)
            ],
        )


def selection_inputs(db, start, end):
    rows = db.execute(
        select(Story.id, Story.title, Story.summary)
        .where(
            Story.status == StoryStatus.published,
            Story.articles.any(
                StoryArticle.is_primary.is_(True)
                & StoryArticle.article.has(
                    (Article.published_at >= start) & (Article.published_at < end)
                )
            ),
        )
        .order_by(Story.id)
    ).all()
    candidates = [
        {
            "story_id": row.id,
            "source_title": row.title,
            "source_summary": row.summary,
            "category": None,
        }
        for row in rows
        if row.title.strip() and row.summary and row.summary.strip()
    ]
    ids = [row["story_id"] for row in candidates]
    if not ids:
        return [], []
    tags = db.execute(
        select(StoryTag.story_id, Tag.name)
        .join(Tag)
        .where(StoryTag.story_id.in_(ids))
        .order_by(
            StoryTag.story_id, StoryTag.relevance_score.desc().nulls_last(), Tag.name
        )
    )
    categories = {}
    for story_id, name in tags:
        categories.setdefault(story_id, name)
    for row in candidates:
        row["category"] = categories.get(row["story_id"])
    events = list(
        db.scalars(
            select(EngagementEvent)
            .join(User, User.id == EngagementEvent.user_id)
            .where(
                User.analytics_consent.is_(True),
                EngagementEvent.story_id.in_(ids),
                EngagementEvent.occurred_at >= start,
                EngagementEvent.occurred_at < end,
                EngagementEvent.ingested_at < end,
                EngagementEvent.event_type.in_(
                    ["like", "dislike", "reaction_removed", "read_complete"]
                ),
            )
        )
    )
    return candidates, events


def save_selection(db, start, end, language, selected, config):
    existing = db.scalar(
        select(WeeklySummary).where(
            WeeklySummary.week_start == start, WeeklySummary.language == language
        )
    )
    if existing is not None:
        return existing.id, False
    if not selected:
        return None, False
    # ON CONFLICT also protects two concurrent runs; never replace frozen counts.
    key = db.scalar(
        insert(WeeklySummary)
        .values(
            week_start=start,
            week_end=end,
            language=language,
            scoring_config=config,
        )
        .on_conflict_do_nothing(index_elements=["week_start", "language"])
        .returning(WeeklySummary.id)
    )
    if key is None:
        return db.scalar(
            select(WeeklySummary.id).where(
                WeeklySummary.week_start == start, WeeklySummary.language == language
            )
        ), False
    for row in selected:
        db.add(
            WeeklySummaryStory(
                summary_id=key,
                **{
                    name: row[name]
                    for name in (
                        "story_id",
                        "rank",
                        "like_count",
                        "read_complete_count",
                        "popularity_score",
                        "source_title",
                        "source_summary",
                    )
                },
            )
        )
    db.flush()
    return key, True
