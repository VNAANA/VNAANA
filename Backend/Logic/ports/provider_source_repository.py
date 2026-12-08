import uuid
from abc import ABC, abstractmethod

from Backend.Logic.domain.provider_source import ProviderSource


class ProviderSourceRepository(ABC):
    @abstractmethod
    async def get_active_sources(self) -> list[ProviderSource]:
        pass

    @abstractmethod
    def get_by_provider_id(
        self,
        provider_id: uuid.UUID,
    ) -> list[ProviderSource]:
        pass
