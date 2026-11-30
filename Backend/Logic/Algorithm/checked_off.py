"""Checked off: stories the user already did something with leave "For you".

Any engagement event counts: read_complete, like, dislike, reaction_removed,
share, and story_seen (the card was on screen, nothing else). Liked or
disliked makes no difference, the story is done either way.

Two rules on top of that:
- It takes effect at the start of the next hour, not straight away. Within
  an hour the feed stays the same, so paging through it doesn't skip or
  repeat stories when one drops out halfway.
- A story that was updated after the user's last event comes back: outlets
  added something new to it.
"""

import uuid
from datetime import datetime, timezone

from Backend.Logic.Algorithm.decay import as_utc
from Backend.Logic.domain.story import Story

LastEventAt = dict[uuid.UUID, datetime]  # story_id → the user's latest event on it


def start_of_hour(now: datetime) -> datetime:
    """The hour the feed is built for, in UTC. 10:37 → 10:00."""
    return (
        as_utc(now).astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)
    )


def is_checked_off(story: Story, last_event_at: LastEventAt) -> bool:
    """True when the user's latest event on the story is not older than the
    story's last update. Only events from before this hour should be passed in.
    """
    last = last_event_at.get(story.id)

    if last is None:
        return False

    return as_utc(last) >= as_utc(story.last_updated_at)


def drop_checked_off(stories: list[Story], last_event_at: LastEventAt) -> list[Story]:
    return [story for story in stories if not is_checked_off(story, last_event_at)]
