"""GET /stories?hide_seen=true: Explore leaves out stories the signed-in user
already viewed. Who counts as tracked, and what reaches the service."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from Backend.Logic.user_service import UserService
from Backend.main import app
from Backend.Presentation.auth import get_optional_subject
from Backend.Presentation.dependencies import get_story_service, get_user_service


@pytest.fixture
def context():
    stories, users = Mock(), Mock()
    stories.list_stories.return_value = []
    users.get_preferred_language.return_value = None
    state = SimpleNamespace(subject=None, stories=stories, users=users)
    app.dependency_overrides[get_story_service] = lambda: stories
    app.dependency_overrides[get_user_service] = lambda: users
    app.dependency_overrides[get_optional_subject] = lambda: state.subject
    try:
        with TestClient(app) as client:
            state.client = client
            yield state
    finally:
        app.dependency_overrides.clear()


def sent(context, name):
    return context.stories.list_stories.call_args.kwargs[name]


def test_without_hide_seen_nothing_is_hidden_and_no_user_is_looked_up(context):
    context.subject = uuid4()

    assert context.client.get("/stories").status_code == 200

    assert sent(context, "hide_seen_by") is None
    assert sent(context, "seen_before") is None
    context.users.get_tracked_user_id.assert_not_called()


def test_hide_seen_hides_for_the_tracked_user(context):
    context.subject = uuid4()
    user_id = uuid4()
    context.users.get_tracked_user_id.return_value = user_id

    response = context.client.get(
        "/stories", params={"hide_seen": "true", "seen_before": "2026-11-30T10:00:00Z"}
    )

    assert response.status_code == 200
    context.users.get_tracked_user_id.assert_called_once_with(context.subject)
    assert sent(context, "hide_seen_by") == user_id
    assert sent(context, "seen_before") == datetime(2026, 11, 30, 10, tzinfo=timezone.utc)


def test_hide_seen_signed_out_or_without_consent_hides_nothing(context):
    context.users.get_tracked_user_id.return_value = None

    assert context.client.get("/stories", params={"hide_seen": "true"}).status_code == 200

    assert sent(context, "hide_seen_by") is None


def test_an_invalid_seen_before_is_rejected(context):
    response = context.client.get(
        "/stories", params={"hide_seen": "true", "seen_before": "yesterday"}
    )

    assert response.status_code == 422
    context.stories.list_stories.assert_not_called()


def test_only_a_user_with_analytics_consent_is_tracked():
    consented, denied = uuid4(), uuid4()
    profiles = {
        str(consented): SimpleNamespace(id=uuid4(), analytics_consent=True),
        str(denied): SimpleNamespace(id=uuid4(), analytics_consent=False),
    }
    repo = Mock()
    repo.get_by_identity.side_effect = lambda provider, sub: profiles.get(sub)
    service = UserService(users=repo, tags=None, events=None, stories=None, articles=None, algorithm=None)

    assert service.get_tracked_user_id(consented) == profiles[str(consented)].id
    assert service.get_tracked_user_id(denied) is None
    assert service.get_tracked_user_id(uuid4()) is None
    assert service.get_tracked_user_id(None) is None
