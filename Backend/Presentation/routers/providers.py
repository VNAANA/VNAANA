"""Admin provider management endpoints."""

import uuid

from fastapi import APIRouter, HTTPException, status

from Backend.Presentation.auth import AdminUser
from Backend.Presentation.dependencies import ProviderServiceDep
from Backend.Presentation.schemas.articles import ProviderRead
from Backend.Presentation.schemas.providers import ProviderStatusUpdate

router = APIRouter(
    prefix="/admin/providers",
    tags=["admin", "providers"],
)


@router.get(
    "",
    response_model=list[ProviderRead],
)
def list_providers(
    _: AdminUser,
    service: ProviderServiceDep,
):
    return service.list_providers()


@router.patch(
    "/{provider_id}/status",
    response_model=ProviderRead,
)
def update_provider_status(
    provider_id: uuid.UUID,
    body: ProviderStatusUpdate,
    _: AdminUser,
    service: ProviderServiceDep,
):
    provider = service.set_enabled(
        provider_id=provider_id,
        is_enabled=body.is_enabled,
    )

    if provider is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Provider not found.",
        )

    return provider