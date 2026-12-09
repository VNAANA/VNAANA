from uuid import UUID

from fastapi import APIRouter, Query

from Backend.Presentation.dependencies import WeeklySummaryServiceDep
from Backend.Presentation.schemas.weekly_summaries import (
    WeeklySummaryDetailRead,
    WeeklySummaryRead,
)

router = APIRouter(prefix="/weekly-summaries", tags=["weekly-summaries"])


@router.get("", response_model=list[WeeklySummaryRead])
def list_weekly_summaries(
    service: WeeklySummaryServiceDep,
    language: str | None = Query(None, min_length=2, max_length=5),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    return service.list_published(language=language, limit=limit, offset=offset)


@router.get("/{summary_id}", response_model=WeeklySummaryDetailRead)
def get_weekly_summary(summary_id: UUID, service: WeeklySummaryServiceDep):
    return service.get_published(summary_id)
