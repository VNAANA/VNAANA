from datetime import datetime, timezone
from unittest.mock import Mock
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

from Backend.Logic.weekly_summary_service import WeeklySummaryService
from Backend.Presentation.dependencies import get_weekly_summary_service
from Backend.Presentation.error_handlers import register_error_handlers
from Backend.Presentation.routers.weekly_summaries import router


def test_public_routes_pagination_validation_and_not_found():
    now = datetime.now(timezone.utc)
    key = uuid4()
    row = dict(
        id=key,
        week_start=now,
        week_end=now,
        language="nl",
        title="Weekly news",
        summary="Summary",
        published_at=now,
    )
    repo = Mock()
    repo.list_published.return_value = [row]
    repo.get_published.return_value = dict(
        row, stories=[], scoring_config={"private": True}
    )
    app = FastAPI()
    register_error_handlers(app)
    app.include_router(router)
    app.dependency_overrides[get_weekly_summary_service] = lambda: WeeklySummaryService(
        repo
    )
    with TestClient(app) as client:
        response = client.get("/weekly-summaries?language=nl&limit=5&offset=2")
        assert response.status_code == 200
        assert response.json()[0]["id"] == str(key)
        repo.list_published.assert_called_once_with(language="nl", limit=5, offset=2)
        response = client.get(f"/weekly-summaries/{key}")
        assert response.status_code == 200
        assert "scoring_config" not in response.json()
        assert response.json()["stories"] == []
        repo.get_published.return_value = None
        assert client.get(f"/weekly-summaries/{key}").status_code == 404
        for path in ("?limit=0", "?limit=101", "?offset=-1", "/invalid-id"):
            assert client.get("/weekly-summaries" + path).status_code == 422
