from Backend.Logic.domain.provider import Provider
from Backend.Logic.ports.provider_repository import ProviderRepository


class ProviderService:
    def __init__(self, repository: ProviderRepository):
        self.repository = repository

    def list_providers(self) -> list[Provider]:
        return self.repository.list_all()

    def get_provider(self, provider_id) -> Provider | None:
        return self.repository.get(provider_id)

    def set_enabled(
        self,
        provider_id,
        is_enabled: bool,
    ) -> Provider | None:
        return self.repository.set_enabled(
            provider_id=provider_id,
            is_enabled=is_enabled,
        )