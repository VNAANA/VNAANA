"""Explore: neutral stories mixed into the ranked feed."""

import random

from Backend.Logic.Algorithm.explore import (
    is_near_zero,
    is_unknown,
    mix_in_neutral,
    neutral_pool,
)
from Backend.Logic.domain.feed import RankedStory
from tests.backend.unit.algorithm.builders import make_story, new_id

HIKING, FOOTBALL, POLITICS, ECONOMY, MUSIC = (new_id() for _ in range(5))
SCORES = {HIKING: 10.0, FOOTBALL: -5.0, MUSIC: 0.5}


def ranked(*names: str) -> list[RankedStory]:
    """Stories in this order, scores counting down so the order is the ranking."""
    return [
        RankedStory(make_story(name), float(len(names) - position))
        for position, name in enumerate(names)
    ]


def titles(feed: list[RankedStory]) -> list[str]:
    return [item.story.title for item in feed]


# ---- what counts as neutral ---------------------------------------------------------

def test_a_story_whose_tags_have_no_score_is_unknown():
    assert is_unknown([POLITICS, ECONOMY], SCORES)


def test_one_scored_tag_makes_a_story_known():
    assert not is_unknown([POLITICS, HIKING], SCORES)


def test_a_tag_whose_score_faded_to_zero_is_unknown_again():
    assert is_unknown([POLITICS], {POLITICS: 0.0})


def test_a_story_without_tags_is_never_neutral():
    assert not is_unknown([], SCORES)
    assert not is_near_zero([], SCORES)


def test_near_zero_is_a_story_score_between_minus_one_and_one():
    assert is_near_zero([MUSIC], SCORES)  # 0.5
    assert is_near_zero([MUSIC, POLITICS], SCORES)  # 0.5, POLITICS left out
    assert not is_near_zero([HIKING], SCORES)  # 10
    assert not is_near_zero([FOOTBALL], SCORES)  # -5


def test_liked_and_disliked_tags_that_cancel_out_count_as_near_zero():
    """The known weak spot of the fallback: strong opinions averaging to 0."""
    assert is_near_zero([HIKING, FOOTBALL], {HIKING: 5.0, FOOTBALL: -5.0})


def test_unknown_stories_come_before_near_zero_ones():
    stories = ranked("hike", "tune 1", "tune 2", "news 1", "news 2", "match")
    tags = {
        stories[0].story.id: [HIKING],
        stories[1].story.id: [MUSIC],
        stories[2].story.id: [MUSIC],
        stories[3].story.id: [POLITICS],
        stories[4].story.id: [ECONOMY],
        stories[5].story.id: [FOOTBALL],
    }

    pool = neutral_pool(stories, tags, SCORES, random.Random("seed"))

    assert set(titles(pool[:2])) == {"news 1", "news 2"}
    assert set(titles(pool[2:])) == {"tune 1", "tune 2"}


# ---- mixing ------------------------------------------------------------------------

def feed_of_unknown_and_known(count: int = 40):
    """Half hiking (known, ranked high), half politics (unknown)."""
    stories = ranked(*[f"hike {i}" for i in range(count)], *[f"news {i}" for i in range(count)])
    tags = {
        item.story.id: [HIKING] if item.story.title.startswith("hike") else [POLITICS]
        for item in stories
    }
    return stories, tags


def test_mixing_keeps_every_story_exactly_once():
    stories, tags = feed_of_unknown_and_known()

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")

    assert len(feed) == len(stories)
    assert {item.story.id for item in feed} == {item.story.id for item in stories}


def test_the_same_seed_gives_the_same_feed():
    stories, tags = feed_of_unknown_and_known()

    first = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")
    again = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")

    assert titles(first) == titles(again)


def test_another_hour_gives_other_picks():
    stories, tags = feed_of_unknown_and_known()

    ten = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")
    eleven = mix_in_neutral(stories, tags, SCORES, seed="user:11:00")

    assert titles(ten) != titles(eleven)


def test_about_one_in_five_slots_is_a_neutral_pick():
    stories, tags = feed_of_unknown_and_known(count=500)

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")
    # Only the first 500 slots: after that the hiking stories run out and the
    # politics stories come up through the ranking anyway.
    picks = sum(item.explore for item in feed[:500])

    assert 70 <= picks <= 130  # 100 expected


def test_picks_are_marked_and_the_rest_keeps_its_ranked_order():
    stories, tags = feed_of_unknown_and_known()

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")
    picks = [item for item in feed if item.explore]
    others = [item for item in feed if not item.explore]

    assert picks
    assert all(item.story.title.startswith("news") for item in picks)
    ranked_order = [item for item in stories if not any(p.story.id == item.story.id for p in picks)]
    assert titles(others) == titles(ranked_order)


def test_a_pick_keeps_its_own_score():
    stories, tags = feed_of_unknown_and_known()
    real_scores = {item.story.id: item.score for item in stories}

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00")

    assert all(item.score == real_scores[item.story.id] for item in feed)


def test_the_first_slot_can_be_a_pick():
    stories, tags = feed_of_unknown_and_known()

    firsts = [
        mix_in_neutral(stories, tags, SCORES, seed=f"user:{hour}:00")[0].explore
        for hour in range(50)
    ]

    assert any(firsts)
    assert not all(firsts)


def test_without_neutral_stories_the_feed_is_the_plain_ranking():
    stories = ranked("hike 1", "hike 2", "match")
    tags = {
        stories[0].story.id: [HIKING],
        stories[1].story.id: [HIKING],
        stories[2].story.id: [FOOTBALL],
    }

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00", chance=1)

    assert titles(feed) == ["hike 1", "hike 2", "match"]
    assert not any(item.explore for item in feed)


def test_chance_zero_turns_it_off():
    stories, tags = feed_of_unknown_and_known()

    feed = mix_in_neutral(stories, tags, SCORES, seed="user:10:00", chance=0)

    assert titles(feed) == titles(stories)


def test_an_empty_feed_stays_empty():
    assert mix_in_neutral([], {}, SCORES, seed="user:10:00") == []
