from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import UUID

import pytest

from Backend.Logic.weekly_selection import rank_stories, week_bounds

START, END = week_bounds(date(2026, 11, 23))


def event(kind, hour=1, user=1, story=1, number=1, received=None):
    at = START + timedelta(hours=hour)
    return SimpleNamespace(
        id=UUID(int=number),
        user_id=UUID(int=user) if user else None,
        story_id=UUID(int=story),
        event_type=kind,
        occurred_at=at,
        ingested_at=received or at,
    )


def candidate(number=1, title=None, category=None):
    return {
        "story_id": UUID(int=number),
        "source_title": title or f"Story {number}",
        "source_summary": "Source",
        "category": category,
    }


def rank(events, stories=None, **kwargs):
    return rank_stories(stories or [candidate()], events, START, END, **kwargs)


def test_weights_deduplication_and_different_users():
    rows = rank(
        [
            event("like"),
            event("like", 2),
            event("read_complete"),
            event("read_complete", 3),
            event("read_complete", user=2),
        ]
    )
    assert rows[0]["like_count"] == 1
    assert rows[0]["read_complete_count"] == 2
    assert rows[0]["popularity_score"] == 7


@pytest.mark.parametrize("kind", ["reaction_removed", "dislike"])
def test_later_reaction_cancels_like(kind):
    assert rank([event("like"), event(kind, 2)]) == []


def test_like_remove_like_and_post_cutoff_removal():
    events = [
        event("like"),
        event("reaction_removed", 2),
        event("like", 3),
        event("reaction_removed", 168),
    ]
    assert rank(events)[0]["popularity_score"] == 3


def test_old_likes_late_events_anonymous_and_wrong_event_name_excluded():
    assert (
        rank(
            [
                event("like", -1),
                event("like", received=END),
                event("read_complete", user=0),
                event("read_completed"),
            ]
        )
        == []
    )


def test_ingestion_breaks_timestamp_tie_independent_of_input_order():
    like = event("like", received=START + timedelta(hours=2))
    removed = event("reaction_removed", received=START + timedelta(hours=3))
    assert rank([removed, like]) == []


def test_title_deduplication_category_limit_and_tie_break():
    stories = [
        candidate(1, "Same", "Sports"),
        candidate(2, " same ", "Sports"),
        candidate(3, category="Sports"),
        candidate(4, category="Science"),
    ]
    rows = rank(
        [event("like", story=n) for n in range(1, 5)], stories, category_limit=1
    )
    assert [row["story_id"].int for row in rows] == [1, 4]
    assert [row["rank"] for row in rows] == [1, 2]


def test_amsterdam_dst_week_not_always_168_hours():
    start, end = week_bounds(date(2026, 3, 23))
    assert end - start == timedelta(hours=167)
    assert start == datetime(2026, 3, 22, 23, tzinfo=timezone.utc)
    with pytest.raises(ValueError):
        week_bounds(date(2026, 3, 24))
