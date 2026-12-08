import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from Backend.Dal.models import (
    Provider as ProviderModel,
)
from Backend.Dal.models import (
    ProviderSource as ProviderSourceModel,
)
from Backend.Logic.domain.provider import Provider
from Backend.Logic.domain.provider_source import ProviderSource
from Backend.Logic.ports.provider_source_repository import (
    ProviderSourceRepository as ProviderSourceRepositoryPort,
)


class ProviderSourceRepository(ProviderSourceRepositoryPort):
    def __init__(self, db: Session):
        self.db = db

    @staticmethod
    def _to_domain(source: ProviderSourceModel) -> ProviderSource:
        return ProviderSource(
            id=source.id,
            provider_id=source.provider_id,
            provider_name=source.provider.name,
            provider_domain=source.provider.domain,
            name=source.name,
            source_type=source.source_type,
            url=source.url,
            poll_interval_minutes=source.poll_interval_minutes,
            is_active=source.is_active,
            configuration=source.configuration or {},
        )

    def get_by_provider_id(
        self,
        provider_id: uuid.UUID,
    ) -> list[ProviderSource]:
        stmt = (
            select(ProviderSourceModel)
            .join(ProviderModel)
            .options(selectinload(ProviderSourceModel.provider))
            .where(ProviderSourceModel.provider_id == provider_id)
            .order_by(ProviderSourceModel.name)
        )

        sources = self.db.scalars(stmt).all()

        return [self._to_domain(source) for source in sources]

    async def get_active_sources(self) -> list[ProviderSource]:
        stmt = (
            select(ProviderSourceModel)
            .join(ProviderModel)
            .options(selectinload(ProviderSourceModel.provider))
            .where(
                ProviderSourceModel.is_active.is_(True),
                ProviderModel.is_enabled.is_(True),
            )
            .order_by(ProviderSourceModel.name)
        )

        sources = self.db.scalars(stmt).all()

        return [self._to_domain(source) for source in sources]

    def set_enabled(
        self,
        provider_id: uuid.UUID,
        is_enabled: bool,
    ) -> Provider | None:
        provider = self.db.get(ProviderModel, provider_id)

        if provider is None:
            return None

        provider.is_enabled = is_enabled

        self.db.flush()

        return self._to_domain(provider)
