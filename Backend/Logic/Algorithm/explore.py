"""Explore: now and then a neutral story instead of the next ranked one.

The ranked feed only shows what the user already likes, so the algorithm
never learns about the rest. Every slot in the feed has a small chance of
holding a neutral story instead. Whatever the user does with it (like,
dislike, read) is scored by the hourly job like any other event.

Neutral, in order of preference:
1. unknown: the story has tags, and none of them has a score for this user.
   A tag whose score faded to 0 counts as unknown again.
2. near zero: when no unknown stories are left, a story whose score is
   between -NEAR_ZERO and NEAR_ZERO.
Stories without tags are never picked: a reaction to them teaches nothing.

The dice are seeded, so the same seed always gives the same feed. The
caller uses the user id and the hour, which keeps paging stable within an
hour and gives new picks every hour.
"""

import random
import uuid
from dataclasses import replace

from Backend.Logic.Algorithm.ranking import story_score
from Backend.Logic.Algorithm.shared_types import StoryTags, TagScores
from Backend.Logic.domain.feed import RankedStory

EXPLORE_CHANCE = 0.2  # 1 in 5 slots
NEAR_ZERO = 1.0


def is_unknown(tag_ids: list[uuid.UUID], tag_scores: TagScores) -> bool:
    return bool(tag_ids) and all(tag_scores.get(tag_id, 0.0) == 0 for tag_id in tag_ids)


def is_near_zero(tag_ids: list[uuid.UUID], tag_scores: TagScores) -> bool:
    # The story score before freshness: an old story the user would like
    # shouldn't count as neutral just because its final score faded.
    return bool(tag_ids) and abs(story_score(tag_ids, tag_scores)) <= NEAR_ZERO


def neutral_pool(
    ranked: list[RankedStory],
    story_tags: StoryTags,
    tag_scores: TagScores,
    rng: random.Random,
) -> list[RankedStory]:
    """The neutral stories in the order they get picked: unknown ones first,
    then near-zero ones, each group shuffled."""
    unknown, near_zero = [], []

    for item in ranked:
        tag_ids = story_tags.get(item.story.id, [])

        if is_unknown(tag_ids, tag_scores):
            unknown.append(item)
        elif is_near_zero(tag_ids, tag_scores):
            near_zero.append(item)

    # Sorted first so the shuffle doesn't depend on the order the database
    # happened to return stories with equal scores in.
    for group in (unknown, near_zero):
        group.sort(key=lambda item: str(item.story.id))
        rng.shuffle(group)

    return unknown + near_zero


def mix_in_neutral(
    ranked: list[RankedStory],
    story_tags: StoryTags,
    tag_scores: TagScores,
    seed: str,
    chance: float = EXPLORE_CHANCE,
) -> list[RankedStory]:
    """The ranked feed with neutral stories mixed in.

    Same stories, same length, every story once: a picked story is taken
    out of its ranked position. When there's nothing neutral left, the slot
    just gets the next ranked story.
    """
    rng = random.Random(seed)
    pool = neutral_pool(ranked, story_tags, tag_scores, rng)

    feed: list[RankedStory] = []
    used: set[uuid.UUID] = set()
    next_ranked = 0
    next_neutral = 0

    while len(feed) < len(ranked):
        # Rolled for every slot, also when the pool is empty, so one slot's
        # outcome doesn't shift the dice for the slots after it.
        explore = rng.random() < chance

        if explore:
            while next_neutral < len(pool) and pool[next_neutral].story.id in used:
                next_neutral += 1

            if next_neutral < len(pool):
                pick = pool[next_neutral]
                feed.append(replace(pick, explore=True))
                used.add(pick.story.id)
                continue

        while ranked[next_ranked].story.id in used:
            next_ranked += 1

        feed.append(ranked[next_ranked])
        used.add(ranked[next_ranked].story.id)

    return feed
