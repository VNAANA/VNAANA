"""Checked off: stories the user already did something with leave "For you"."""

from datetime import datetime, timedelta, timezone

from Backend.Logic.Algorithm.checked_off import drop_checked_off, is_checked_off, start_of_hour
from tests.backend.unit.algorithm.builders import NOW, days_ago, make_story


def test_start_of_hour():
    assert start_of_hour(datetime(2026, 11, 30, 10, 37, 12, 5, tzinfo=timezone.utc)) == datetime(
        2026, 11, 30, 10, 0, tzinfo=timezone.utc
    )


def test_start_of_hour_is_in_utc():
    amsterdam = timezone(timedelta(hours=1))
    assert start_of_hour(datetime(2026, 11, 30, 10, 37, tzinfo=amsterdam)) == datetime(
        2026, 11, 30, 9, 0, tzinfo=timezone.utc
    )


def test_a_story_without_events_stays():
    story = make_story()
    assert not is_checked_off(story, {})


def test_a_story_with_an_event_after_its_last_update_is_checked_off():
    story = make_story(updated_days_ago=2)
    assert is_checked_off(story, {story.id: days_ago(1)})


def test_a_story_updated_after_the_last_event_comes_back():
    story = make_story(updated_days_ago=1)
    assert not is_checked_off(story, {story.id: days_ago(2)})


def test_an_event_at_the_exact_update_time_checks_it_off():
    story = make_story(updated_days_ago=1)
    assert is_checked_off(story, {story.id: days_ago(1)})


def test_naive_timestamps_are_treated_as_utc():
    """SQLite gives naive datetimes, Postgres aware ones."""
    story = make_story(updated_days_ago=2)
    assert is_checked_off(story, {story.id: days_ago(1).replace(tzinfo=None)})


def test_drop_checked_off_keeps_the_order_of_the_rest():
    read, fresh, updated = make_story("read"), make_story("fresh"), make_story("updated")
    last_event_at = {read.id: NOW, updated.id: days_ago(1)}

    kept = drop_checked_off([read, fresh, updated], last_event_at)

    assert [story.title for story in kept] == ["fresh", "updated"]
