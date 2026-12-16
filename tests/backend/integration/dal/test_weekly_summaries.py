"""Weekly storage constraints and cleanup against the migrated test database."""

from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from Backend.Dal.models import Story, WeeklySummary, WeeklySummaryStory
from Backend.Dal.repositories.story_repository import StoryRepository

START = datetime(2026, 12, 6, 23, tzinfo=timezone.utc)  # Monday midnight Amsterdam


def summary(**changes):
    values = dict(
        week_start=START,
        week_end=START + timedelta(days=7),
        language="nl",
        scoring_config={
            "version": 1,
            "like_weight": 3,
            "read_complete_weight": 2,
            "timezone": "Europe/Amsterdam",
        },
    )
    return WeeklySummary(**(values | changes))


def test_defaults_and_unique_week_language(db):
    row = summary()
    db.add(row)
    db.flush()
    assert row.status == "draft"
    assert row.created_at is not None
    assert row.summary is None
    assert row.scoring_config["like_weight"] == 3
    with pytest.raises(IntegrityError), db.begin_nested():
        db.add(summary())
        db.flush()
    db.add(summary(language="en"))
    db.flush()


@pytest.mark.parametrize("changes", [{"status": "invalid"}, {"week_end": START}])
def test_invalid_summary_rejected(db, changes):
    with pytest.raises(IntegrityError), db.begin_nested():
        db.add(summary(**changes))
        db.flush()


def seed_selection(db):
    weekly = summary()
    story = Story(title="Original", summary="Source summary", last_updated_at=START)
    db.add_all([weekly, story])
    db.flush()
    link = WeeklySummaryStory(
        summary_id=weekly.id,
        story_id=story.id,
        rank=1,
        like_count=2,
        read_complete_count=3,
        popularity_score=12,
        source_title=story.title,
        source_summary=story.summary,
    )
    db.add(link)
    db.flush()
    return weekly, story, link


@pytest.mark.parametrize(
    "field,value",
    [
        ("rank", 0),
        ("like_count", -1),
        ("read_complete_count", -1),
        ("popularity_score", -1),
    ],
)
def test_negative_counts_and_invalid_rank_rejected(db, field, value):
    _, _, link = seed_selection(db)
    with pytest.raises(IntegrityError), db.begin_nested():
        setattr(link, field, value)
        db.flush()


def test_rank_unique_and_story_delete_restricted(db):
    weekly, story, _ = seed_selection(db)
    other = Story(title="Other")
    db.add(other)
    db.flush()
    with pytest.raises(IntegrityError), db.begin_nested():
        db.add(
            WeeklySummaryStory(
                summary_id=weekly.id,
                story_id=other.id,
                rank=1,
                like_count=0,
                read_complete_count=1,
                popularity_score=2,
                source_title="Other",
                source_summary="Text",
            )
        )
        db.flush()
    with pytest.raises(IntegrityError), db.begin_nested():
        db.execute(delete(Story).where(Story.id == story.id))


def test_cleanup_preserves_sources_and_summary_delete_cascades(db):
    weekly, story, link = seed_selection(db)
    expired = Story(title="Expired", last_updated_at=START)
    db.add(expired)
    db.flush()
    # Editing live content cannot alter the saved AI input.
    story.title = "Changed"
    story.summary = "Changed summary"
    db.flush()
    assert link.source_title == "Original"
    assert link.source_summary == "Source summary"
    StoryRepository(db).delete_older_than(START + timedelta(days=30))
    assert db.scalar(select(Story.id).where(Story.id == story.id)) == story.id
    assert db.scalar(select(Story.id).where(Story.id == expired.id)) is None
    db.execute(delete(WeeklySummary).where(WeeklySummary.id == weekly.id))
    assert (
        db.scalar(
            select(WeeklySummaryStory.story_id).where(
                WeeklySummaryStory.summary_id == weekly.id
            )
        )
        is None
    )
    assert db.scalar(select(Story.id).where(Story.id == story.id)) == story.id
