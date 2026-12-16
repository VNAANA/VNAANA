from uuid import UUID

from Backend.Logic.exceptions import NotFoundError
from Backend.Logic.ports.weekly_summary_repository import WeeklySummaryRepository


class WeeklySummaryService:
    def __init__(self, repository: WeeklySummaryRepository):
        self.repository = repository

    def list_published(self, *, language=None, limit=20, offset=0):
        return self.repository.list_published(
            language=language, limit=limit, offset=offset
        )

    def get_published(self, summary_id: UUID):
        summary = self.repository.get_published(summary_id)
        if summary is None:
            raise NotFoundError("Weekly summary", summary_id)
        return summary
