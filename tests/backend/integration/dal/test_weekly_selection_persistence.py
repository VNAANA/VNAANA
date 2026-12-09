"""Persistence checks for frozen weekly selections."""

from datetime import date
from uuid import uuid4

from sqlalchemy import select

from Backend.Dal.models import Story, WeeklySummary, WeeklySummaryStory
from Backend.Dal.repositories.weekly_summary_repository import save_selection
from Backend.Logic.weekly_selection import week_bounds


def test_frozen_selection_is_not_replaced_on_rerun(db):
    start, end = week_bounds(date(2026, 11, 23))
    story = Story(id=uuid4(), title="Source", summary="Snapshot")
    db.add(story)
    db.flush()
    row = {
        "story_id": story.id,
        "rank": 1,
        "like_count": 2,
        "read_complete_count": 1,
        "popularity_score": 8,
        "source_title": "Source",
        "source_summary": "Snapshot",
    }
    key, created = save_selection(db, start, end, "nl", [row], {"like_weight": 3})
    assert created
    again, created = save_selection(
        db, start, end, "nl", [dict(row, popularity_score=100)], {}
    )
    assert (again, created) == (key, False)
    assert db.get(WeeklySummary, key).status == "draft"
    saved = db.get(WeeklySummaryStory, (key, story.id))
    assert saved.popularity_score == 8
    assert saved.source_summary == "Snapshot"


def test_no_engagement_does_not_create_empty_summary(db):
    start, end = week_bounds(date(2026, 11, 23))
    assert save_selection(db, start, end, "nl", [], {}) == (None, False)
    assert (
        db.scalar(select(WeeklySummary.id).where(WeeklySummary.week_start == start))
        is None
    )
