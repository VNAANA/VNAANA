from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from Backend.Presentation.auth import AdminUser
from Backend.Presentation.dependencies import DashboardServiceDep
from Backend.Presentation.schemas.dashboard import (
    DashboardArticleList,
    DashboardSummary,
    ProviderDashboardStats,
    ResponseCodeDistribution,
)

router = APIRouter(
    prefix="/admin/dashboard",
    tags=["admin", "dashboard"],
)


@router.get(
    "/response-codes",
    response_model=list[ResponseCodeDistribution],
)
def get_response_code_distribution(
    _: AdminUser,
    service: DashboardServiceDep,
):
    return service.get_response_code_distribution()


@router.get(
    "/summary",
    response_model=DashboardSummary,
)
def get_dashboard_summary(
    _: AdminUser,
    service: DashboardServiceDep,
):
    return service.get_summary()


@router.get(
    "/providers",
    response_model=list[ProviderDashboardStats],
)
def get_provider_dashboard_stats(
    _: AdminUser,
    service: DashboardServiceDep,
):
    return service.get_provider_stats()


@router.get(
    "/articles",
    response_model=DashboardArticleList,
)
def get_dashboard_articles(
    _: AdminUser,
    service: DashboardServiceDep,
    provider_id: UUID | None = None,
    language: str | None = None,
    scrape_status: Literal["successful", "failed", "pending"] | None = None,
    collected_from: datetime | None = None,
    collected_to: datetime | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    if (
        collected_from is not None
        and collected_to is not None
        and collected_from > collected_to
    ):
        raise HTTPException(
            status_code=422,
            detail="collected_from must be before or equal to collected_to.",
        )

    return service.get_articles(
        provider_id=provider_id,
        language=language,
        scrape_status=scrape_status,
        collected_from=collected_from,
        collected_to=collected_to,
        limit=limit,
        offset=offset,
    )
