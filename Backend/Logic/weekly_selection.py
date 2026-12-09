"""Deterministic weekly popularity, independent of AI and database access."""

from collections import Counter
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo


def week_bounds(monday):
    if monday.weekday() != 0:
        raise ValueError("Week start must be a Monday")
    zone = ZoneInfo("Europe/Amsterdam")
    return tuple(
        datetime.combine(day, time.min, zone).astimezone(timezone.utc)
        for day in (monday, monday + timedelta(days=7))
    )


def _counts(stories, events, start, end):
    latest, reads = {}, set()
    eligible = {s["story_id"] for s in stories}
    for event in events:
        if (
            event.story_id not in eligible
            or event.user_id is None
            or not start <= event.occurred_at < end
            or event.ingested_at >= end
        ):
            continue
        pair = (event.user_id, event.story_id)
        if event.event_type == "read_complete":
            reads.add(pair)
        elif event.event_type in {"like", "dislike", "reaction_removed"}:
            order = (event.occurred_at, event.ingested_at, str(event.id))
            if pair not in latest or order > latest[pair][0]:
                latest[pair] = (order, event.event_type)
    likes = Counter(pair[1] for pair, (_, kind) in latest.items() if kind == "like")
    completed = Counter(pair[1] for pair in reads)
    return likes, completed


def rank_stories(stories, events, start, end, *, limit=10, category_limit=3):
    """Rank consenting users' weekly activity known before the cutoff.

    Late arrivals and previous weeks' likes do not qualify.
    """
    if not 1 <= limit <= 50 or category_limit < 1:
        raise ValueError("Limit must be 1..50 and category limit must be positive")
    likes, completed = _counts(stories, events, start, end)
    ranked = []
    for story in stories:
        key = story["story_id"]
        score = 3 * likes[key] + 2 * completed[key]
        if score:
            ranked.append(
                dict(
                    story,
                    like_count=likes[key],
                    read_complete_count=completed[key],
                    popularity_score=score,
                )
            )
    ranked.sort(
        key=lambda s: (-s["popularity_score"], -s["like_count"], str(s["story_id"]))
    )
    selected, categories, titles = [], Counter(), set()
    for story in ranked:
        title = " ".join(story["source_title"].casefold().split())
        category = story.get("category")
        if title in titles or (category and categories[category] >= category_limit):
            continue
        selected.append(dict(story, rank=len(selected) + 1))
        titles.add(title)
        if category:
            categories[category] += 1
        if len(selected) == limit:
            break
    return selected
