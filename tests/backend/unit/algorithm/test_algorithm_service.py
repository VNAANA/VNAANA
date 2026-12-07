"""AlgorithmService: the hourly job and the "For you" feed (D3, D10, D11, D12).

Runs against the in-memory fakes, so this is the whole Logic side of the
algorithm without a database.
"""

from datetime import timedelta

import pytest

from Backend.Logic.algorithm_service import AlgorithmService
from Backend.Logic.domain.feed import FeedStatus
from Backend.Logic.domain.story import StoryStatus
from Backend.Logic.domain.story_reaction import Reaction
from Backend.Logic.exceptions import NotFoundError
from tests.backend.unit.algorithm.builders import (
    NOW,
    declared,
    make_event,
    make_reaction,
    make_story,
    make_user,
    new_id,
)

HIKING, SPORT, EDUCATION, FOOTBALL, POLITICS, ECONOMY = (new_id() for _ in range(6))


def add_user(repo, users, *, consent=True):
    user = users.add(make_user(consent=consent))
    repo.add_user(user)
    return user


def worked_example_user(repo, users):
    """The user from the design doc's worked example, as stored data."""
    user = add_user(repo, users)
    past = {
        name: repo.add_story(make_story(name, updated_days_ago=40), tags)
        for name, tags in [
            ("A", [HIKING]), ("B", [HIKING, EDUCATION]), ("C", [HIKING, SPORT]), ("D", [HIKING]),
            ("E", [HIKING]), ("F", [EDUCATION]), ("G", [SPORT, FOOTBALL]),
        ]
    }
    repo.events += [
        make_event(user.id, past["A"].id, "share", happened_days_ago=3),
        make_event(user.id, past["B"].id, "share", happened_days_ago=6),
        make_event(user.id, past["E"].id, "read_complete"),
        make_event(user.id, past["F"].id, "read_complete", happened_days_ago=6),
    ]
    # Likes and dislikes are engagement events too (Algorithm/reactions.py).
    repo.events += [
        make_event(user.id, past[story].id, reaction, happened_days_ago=days)
        for story, reaction, days in [("C", "like", 3), ("D", "like", 0), ("G", "dislike", 0)]
    ]
    repo.declared_tags[user.id] = [declared(t, declared_days_ago=15) for t in (HIKING, SPORT, EDUCATION)]
    return user


def todays_stories(repo):
    for name, tags, days in [
        ("S1", [HIKING], 0), ("S2", [HIKING, SPORT], 15), ("S3", [EDUCATION, POLITICS], 3),
        ("S4", [SPORT, FOOTBALL], 0), ("S5", [ECONOMY], 0),
    ]:
        repo.add_story(make_story(name, updated_days_ago=days), tags)


# ---- hourly job ------------------------------------------------------------------

def test_job_stores_the_worked_example_scores(repo, users, algorithm_service):
    user = worked_example_user(repo, users)

    scored = algorithm_service.run_scoring(now=NOW)

    assert scored == 1
    assert repo.scores[user.id] == {
        HIKING: pytest.approx(15.8),
        EDUCATION: pytest.approx(7.3),
        SPORT: pytest.approx(-0.7),
        FOOTBALL: pytest.approx(-5.0),
    }


def test_job_ignores_actions_older_than_30_days(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(updated_days_ago=40), [HIKING])
    repo.events.append(make_event(user.id, story.id, "share", happened_days_ago=31))

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {}


# ---- likes and dislikes come from the engagement events ---------------------------

def test_a_like_event_counts_as_a_like(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(), [HIKING])
    repo.events.append(make_event(user.id, story.id, "like"))

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {HIKING: pytest.approx(2.0)}


def test_tapping_like_again_and_again_is_still_one_like(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(), [HIKING])
    repo.events += [
        make_event(user.id, story.id, "like", happened_days_ago=0.3),
        make_event(user.id, story.id, "reaction_removed", happened_days_ago=0.2),
        make_event(user.id, story.id, "like", happened_days_ago=0.1),
    ]

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {HIKING: pytest.approx(2.0, abs=0.01)}


def test_an_undone_like_counts_for_nothing(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(), [HIKING])
    repo.events += [
        make_event(user.id, story.id, "like", happened_days_ago=1),
        make_event(user.id, story.id, "reaction_removed"),
    ]

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {}


def test_not_interested_after_a_like_is_a_dislike(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(), [HIKING])
    repo.events += [
        make_event(user.id, story.id, "like", happened_days_ago=1),
        make_event(user.id, story.id, "dislike"),
    ]

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {HIKING: pytest.approx(-5.0)}


def test_the_story_reactions_table_is_not_read(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story(), [HIKING])
    repo.reactions[(user.id, story.id)] = make_reaction(user.id, story.id, Reaction.like)

    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == {}


def test_job_skips_and_cleans_up_users_without_consent(repo, users, algorithm_service):
    user = add_user(repo, users, consent=False)
    repo.scores[user.id] = {HIKING: 99.0}  # left over from when consent was on

    scored = algorithm_service.run_scoring(now=NOW)

    assert scored == 0
    assert user.id not in repo.scores


# ---- feed: the four statuses ------------------------------------------------------

def test_feed_without_user_is_not_logged_in(algorithm_service):
    assert algorithm_service.get_feed(None).status == FeedStatus.not_logged_in


def test_feed_for_unknown_user_raises_not_found(algorithm_service):
    with pytest.raises(NotFoundError):
        algorithm_service.get_feed(new_id())


def test_feed_without_consent(repo, users, algorithm_service):
    user = add_user(repo, users, consent=False)
    assert algorithm_service.get_feed(user.id).status == FeedStatus.no_consent


# ---- feed: unlocking (D10 revised) -------------------------------------------------

def test_declared_tags_unlock_the_feed(repo, users, algorithm_service):
    """One declared tag is enough: the user told us what they like."""
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(HIKING)]
    algorithm_service.run_scoring(now=NOW)

    assert algorithm_service.get_feed(user.id, now=NOW).status == FeedStatus.available


def test_feed_is_locked_without_declared_tags_and_too_few_actions(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story("hike"), [HIKING])
    repo.events.append(make_event(user.id, story.id, "share"))  # hiking 5, needs 15
    algorithm_service.run_scoring(now=NOW)

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert feed.status == FeedStatus.locked
    assert feed.stories == []


def test_actions_alone_can_still_unlock_the_feed(repo, users, algorithm_service):
    user = add_user(repo, users)
    story = repo.add_story(make_story("hike"), [HIKING])
    repo.events += [make_event(user.id, story.id, "share") for _ in range(3)]  # hiking 15
    algorithm_service.run_scoring(now=NOW)

    assert algorithm_service.get_feed(user.id, now=NOW).status == FeedStatus.available


# ---- feed: before the first hourly run ---------------------------------------------

def test_feed_scores_a_new_user_on_the_spot(repo, users, algorithm_service):
    """Just onboarded, the hourly job hasn't run yet: no waiting for it."""
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(SPORT)]
    repo.add_story(make_story("hike"), [HIKING])
    repo.add_story(make_story("match"), [SPORT])

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert feed.status == FeedStatus.available
    assert [(r.story.title, r.score) for r in feed.stories] == [("match", 5.0), ("hike", 0.0)]


def test_on_the_spot_scores_are_not_saved(repo, users, algorithm_service):
    """The feed only reads; storing scores stays the hourly job's job."""
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(SPORT)]

    algorithm_service.get_feed(user.id, now=NOW)

    assert user.id not in repo.scores


def test_feed_uses_stored_scores_when_there_are_any(repo, users, algorithm_service):
    """Once the job has run, the feed doesn't recompute; it reads what's stored."""
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(SPORT)]
    repo.scores[user.id] = {HIKING: 20.0}  # deliberately different from what SPORT would give
    repo.add_story(make_story("hike"), [HIKING])
    repo.add_story(make_story("match"), [SPORT])

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert [r.story.title for r in feed.stories] == ["hike", "match"]


# ---- feed: the ranking ------------------------------------------------------------

def test_feed_matches_the_worked_example(repo, users, algorithm_service):
    user = worked_example_user(repo, users)
    todays_stories(repo)
    algorithm_service.run_scoring(now=NOW)

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert feed.status == FeedStatus.available
    # S3 is education + politics. Politics has no score, so it is left out:
    # S3 counts as education alone, 7.3 × 0.9 freshness = 6.57.
    assert [(r.story.title, round(r.score, 3)) for r in feed.stories] == [
        ("S1", 15.8), ("S3", 6.57), ("S2", 3.775), ("S5", 0.0), ("S4", -2.85),
    ]


def test_feed_paging(repo, users, algorithm_service):
    user = worked_example_user(repo, users)
    todays_stories(repo)
    algorithm_service.run_scoring(now=NOW)

    page = algorithm_service.get_feed(user.id, limit=2, offset=1, now=NOW)

    assert [r.story.title for r in page.stories] == ["S3", "S2"]


def test_feed_only_contains_published_stories_from_the_last_30_days(repo, users, algorithm_service):
    user = worked_example_user(repo, users)
    repo.add_story(make_story("fresh"), [HIKING])
    repo.add_story(make_story("draft", status=StoryStatus.draft), [HIKING])
    repo.add_story(make_story("too old", updated_days_ago=31), [HIKING])
    algorithm_service.run_scoring(now=NOW)

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert [r.story.title for r in feed.stories] == ["fresh"]


# ---- feed: checked-off stories ------------------------------------------------------

def hiking_user_with_stories(repo, users, *titles):
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(HIKING)]
    stories = {title: repo.add_story(make_story(title), [HIKING]) for title in titles}
    return user, stories


def event(user, story, event_type="read_complete", *, minutes_ago):
    e = make_event(user.id, story.id, event_type)
    e.occurred_at = NOW - timedelta(minutes=minutes_ago)
    return e


@pytest.mark.parametrize(
    "event_type", ["read_complete", "like", "dislike", "reaction_removed", "share", "story_seen"]
)
def test_any_event_from_before_this_hour_checks_a_story_off(repo, users, algorithm_service, event_type):
    user, stories = hiking_user_with_stories(repo, users, "done", "new")
    # Updated two hours ago, the user did something with it an hour and a half ago.
    stories["done"].last_updated_at = NOW - timedelta(hours=2)
    repo.events.append(event(user, stories["done"], event_type, minutes_ago=90))

    feed = algorithm_service.get_feed(user.id, now=NOW + timedelta(minutes=30))

    assert [r.story.title for r in feed.stories] == ["new"]


def test_an_event_from_this_hour_only_counts_from_the_next_hour(repo, users, algorithm_service):
    user, stories = hiking_user_with_stories(repo, users, "read")
    stories["read"].last_updated_at = NOW - timedelta(hours=1)
    repo.events.append(event(user, stories["read"], minutes_ago=0))  # 12:00

    at_12_59 = algorithm_service.get_feed(user.id, now=NOW + timedelta(minutes=59))
    at_13_00 = algorithm_service.get_feed(user.id, now=NOW + timedelta(hours=1))

    assert [r.story.title for r in at_12_59.stories] == ["read"]
    assert at_13_00.stories == []


def test_a_story_updated_after_the_user_saw_it_comes_back(repo, users, algorithm_service):
    user, stories = hiking_user_with_stories(repo, users, "elections")
    repo.events.append(event(user, stories["elections"], "story_seen", minutes_ago=180))
    stories["elections"].last_updated_at = NOW - timedelta(minutes=90)  # new articles since

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert [r.story.title for r in feed.stories] == ["elections"]


def test_other_users_events_check_nothing_off(repo, users, algorithm_service):
    user, stories = hiking_user_with_stories(repo, users, "story")
    other = add_user(repo, users)
    stories["story"].last_updated_at = NOW - timedelta(hours=2)
    repo.events.append(event(other, stories["story"], minutes_ago=90))

    feed = algorithm_service.get_feed(user.id, now=NOW)

    assert [r.story.title for r in feed.stories] == ["story"]


def test_seeing_a_story_does_not_change_the_scores(repo, users, algorithm_service):
    user, stories = hiking_user_with_stories(repo, users, "hike")
    algorithm_service.run_scoring(now=NOW)
    before = dict(repo.scores[user.id])

    repo.events.append(event(user, stories["hike"], "story_seen", minutes_ago=30))
    algorithm_service.run_scoring(now=NOW)

    assert repo.scores[user.id] == before


# ---- feed: neutral picks ------------------------------------------------------------

@pytest.fixture
def exploring_service(repo, users):
    """The real chance of a neutral pick, as in the API."""
    return AlgorithmService(algorithm=repo, users=users)


def hiking_user_with_unknown_stories(repo, users):
    user = add_user(repo, users)
    repo.declared_tags[user.id] = [declared(HIKING)]
    for i in range(30):
        repo.add_story(make_story(f"hike {i}"), [HIKING])
        repo.add_story(make_story(f"news {i}"), [POLITICS])
    return user


def test_the_feed_mixes_in_neutral_picks(repo, users, exploring_service):
    user = hiking_user_with_unknown_stories(repo, users)

    feed = exploring_service.get_feed(user.id, limit=60, now=NOW)
    picks = [r for r in feed.stories if r.explore]

    assert picks
    assert all(r.story.title.startswith("news") for r in picks)


def test_the_feed_stays_the_same_within_an_hour(repo, users, exploring_service):
    user = hiking_user_with_unknown_stories(repo, users)

    at_12_05 = exploring_service.get_feed(user.id, limit=60, now=NOW + timedelta(minutes=5))
    at_12_55 = exploring_service.get_feed(user.id, limit=60, now=NOW + timedelta(minutes=55))

    assert [r.story.id for r in at_12_05.stories] == [r.story.id for r in at_12_55.stories]


def test_paging_through_the_feed_never_repeats_or_skips_a_story(repo, users, exploring_service):
    user = hiking_user_with_unknown_stories(repo, users)

    whole = exploring_service.get_feed(user.id, limit=60, now=NOW).stories
    pages = [
        r
        for offset in range(0, 60, 20)
        for r in exploring_service.get_feed(user.id, limit=20, offset=offset, now=NOW).stories
    ]

    assert [r.story.id for r in pages] == [r.story.id for r in whole]
    assert len({r.story.id for r in pages}) == 60


def test_the_explore_flag_is_not_in_the_api_response():
    """The user shouldn't be able to tell a neutral pick from the rest."""
    from Backend.Presentation.schemas.feed import RankedStoryRead

    assert "explore" not in RankedStoryRead.model_fields
