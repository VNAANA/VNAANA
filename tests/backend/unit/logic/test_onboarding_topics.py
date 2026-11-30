"""Topics are picked once, in onboarding: at most 3 liked and 3 disliked,
and fixed once onboarding is completed. No database."""

from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from Backend.Logic.exceptions import ConflictError
from Backend.Logic.user_service import UserService
from Backend.Presentation.schemas.users import TopicPreferences, UserTagsUpdate


def make_service(onboarding_completed: bool):
    user = SimpleNamespace(id=uuid4(), onboarding_completed=onboarding_completed)
    users, tags = Mock(), Mock()
    users.get.return_value = user
    users.update.return_value = user
    users.replace_tags.return_value = []
    tags.get_many.side_effect = lambda ids: [SimpleNamespace(id=i) for i in ids]
    service = UserService(users=users, tags=tags, events=None,
                          stories=None, articles=None, algorithm=None)
    return service, users, user


def test_three_topics_per_list_are_allowed():
    prefs = TopicPreferences(liked=["A", "B", "C"], disliked=["D", "E", "F"])
    assert prefs.liked == ["A", "B", "C"]
    assert prefs.disliked == ["D", "E", "F"]


@pytest.mark.parametrize("lists", [
    {"liked": ["A", "B", "C", "D"]},
    {"disliked": ["A", "B", "C", "D"]},
])
def test_more_than_three_topics_per_list_is_rejected(lists):
    with pytest.raises(ValidationError):
        TopicPreferences(**lists)


def test_duplicates_do_not_count_towards_the_limit():
    assert TopicPreferences(liked=["A", "A", "B", "C"]).liked == ["A", "B", "C"]


def test_more_than_three_liked_tag_ids_is_rejected():
    UserTagsUpdate(tag_ids=[uuid4() for _ in range(3)])
    with pytest.raises(ValidationError):
        UserTagsUpdate(tag_ids=[uuid4() for _ in range(4)])


def test_topics_can_be_saved_during_onboarding():
    service, users, user = make_service(onboarding_completed=False)
    service.update_user(user.id, {"preferences": {"liked": ["A"], "disliked": []}})
    service.set_tags(user.id, [uuid4()])
    users.update.assert_called_once()
    users.replace_tags.assert_called_once()


def test_topics_are_fixed_after_onboarding():
    service, users, user = make_service(onboarding_completed=True)
    with pytest.raises(ConflictError):
        service.update_user(user.id, {"preferences": {"liked": ["A"], "disliked": []}})
    with pytest.raises(ConflictError):
        service.set_tags(user.id, [uuid4()])
    users.update.assert_not_called()
    users.replace_tags.assert_not_called()


def test_onboarding_cannot_be_reopened():
    service, users, user = make_service(onboarding_completed=True)
    with pytest.raises(ConflictError):
        service.update_user(user.id, {"onboarding_completed": False})
    users.update.assert_not_called()


def test_other_profile_changes_still_work_after_onboarding():
    service, users, user = make_service(onboarding_completed=True)
    # PATCH /users only passes the fields that were sent.
    service.update_user(user.id, {"language": "nl"})
    service.update_user(user.id, {"onboarding_completed": True})
    assert users.update.call_count == 2
