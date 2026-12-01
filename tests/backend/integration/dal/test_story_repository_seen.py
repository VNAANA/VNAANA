"""StoryRepository.list(hide_seen_by=...) on the real migrated Postgres database:
Explore leaves out the stories the user already viewed (a story_seen event).

The database is the real migrated Postgres from tests/backend/integration/conftest.py;
the story_seen event type comes from its migration.
"""

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from Backend.Dal.models import EngagementEvent, Story, StoryStatus, User
from Backend.Dal.repositories.story_repository import StoryRepository

NOW = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)


@pytest.fixture
def repo(db) -> StoryRepository:
    return StoryRepository(db)


def add_user(db) -> User:
    user = User(
        auth_provider="email", auth_subject=str(uuid.uuid4()), analytics_consent=True
    )
    db.add(user)
    db.commit()
    return user


def add_story(db, title, updated=NOW - timedelta(hours=2)) -> Story:
    story = Story(title=title, status=StoryStatus.published, last_updated_at=updated)
    db.add(story)
    db.commit()
    return story


def add_event(db, user, story, event_type="story_seen", occurred=NOW) -> None:
    db.add(
        EngagementEvent(
            user_id=user.id,
            session_id=uuid.uuid4(),
            story_id=story.id,
            event_type=event_type,
            occurred_at=occurred,
            ingested_at=occurred,
        )
    )
    db.commit()


def listed(repo, **kwargs) -> set[uuid.UUID]:
    return {story.id for story in repo.list(limit=100, **kwargs)}


def test_a_seen_story_is_left_out_for_that_user_only(db, repo):
    viewer, other = add_user(db), add_user(db)
    seen, unseen = add_story(db, "Seen"), add_story(db, "Unseen")
    add_event(db, viewer, seen)

    assert seen.id not in listed(repo, hide_seen_by=viewer.id)
    assert unseen.id in listed(repo, hide_seen_by=viewer.id)
    assert seen.id in listed(repo, hide_seen_by=other.id)


def test_without_hide_seen_by_everything_is_listed(db, repo):
    viewer = add_user(db)
    seen = add_story(db, "Seen")
    add_event(db, viewer, seen)

    assert seen.id in listed(repo)


def test_other_events_do_not_hide_a_story(db, repo):
    viewer = add_user(db)
    shared = add_story(db, "Shared")
    add_event(db, viewer, shared, event_type="share")

    assert shared.id in listed(repo, hide_seen_by=viewer.id)


def test_a_story_updated_after_it_was_seen_comes_back(db, repo):
    viewer = add_user(db)
    story = add_story(db, "Updated", updated=NOW + timedelta(minutes=5))
    add_event(db, viewer, story, occurred=NOW)

    assert story.id in listed(repo, hide_seen_by=viewer.id)


def test_only_views_before_seen_before_count(db, repo):
    viewer = add_user(db)
    earlier, while_scrolling = add_story(db, "Earlier"), add_story(db, "Scrolling")
    add_event(db, viewer, earlier, occurred=NOW - timedelta(minutes=30))
    add_event(db, viewer, while_scrolling, occurred=NOW + timedelta(minutes=1))

    result = listed(repo, hide_seen_by=viewer.id, seen_before=NOW)

    assert earlier.id not in result
    assert while_scrolling.id in result


def test_paging_skips_seen_stories_without_short_pages(db, repo):
    viewer = add_user(db)
    stories = [
        add_story(db, f"Story {i}", updated=NOW - timedelta(hours=10 - i))
        for i in range(5)
    ]
    add_event(db, viewer, stories[4])  # the newest
    add_event(db, viewer, stories[2])

    first = repo.list(hide_seen_by=viewer.id, limit=2, offset=0)
    second = repo.list(hide_seen_by=viewer.id, limit=2, offset=2)

    # Only this test's stories, newest first, without the two seen ones.
    ours = {story.id for story in stories}
    ids = [story.id for story in first + second if story.id in ours]
    assert ids[:3] == [stories[3].id, stories[1].id, stories[0].id]
