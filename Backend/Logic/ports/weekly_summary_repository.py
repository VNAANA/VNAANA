from typing import Protocol
from uuid import UUID


class WeeklySummaryRepository(Protocol):
    def list_published(
        self, *, language: str | None, limit: int, offset: int
    ) -> list[dict]: ...

    def get_published(self, summary_id: UUID) -> dict | None: ...
