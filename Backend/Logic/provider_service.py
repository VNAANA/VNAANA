
from uuid import UUID

from Backend.Logic.domain.provider import Provider
from Backend.Logic.domain.provider_source import ProviderSource
from Backend.Logic.ports.provider_repository import ProviderRepository
from Backend.Logic.ports.provider_source_repository import (
    ProviderSourceRepository,
)


class ProviderService:
    def __init__(
        self,
        repository: ProviderRepository,
        source_repository: ProviderSourceRepository,
    ):
        self.repository = repository
        self.source_repository = source_repository

    def list_providers(self) -> list[Provider]:
        return self.repository.list_all()

    def get_provider(self, provider_id: UUID) -> Provider | None:
        return self.repository.get(provider_id)

    def get_provider_sources(
        self,
        provider_id: UUID,
    ) -> list[ProviderSource]:
        return self.source_repository.get_by_provider_id(provider_id)

    def set_enabled(
        self,
        provider_id: UUID,
        is_enabled: bool,
    ) -> Provider | None:
        return self.repository.set_enabled(
            provider_id=provider_id,
            is_enabled=is_enabled,
        )
