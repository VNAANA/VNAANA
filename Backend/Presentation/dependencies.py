"""FastAPI dependency wiring.

Presentation owns the request-scoped database session and constructs the
application services with their repository dependencies.

Routers only depend on services.
"""

from functools import lru_cache, partial
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from Backend.config import get_settings
from Backend.Dal.repositories.algorithm_repository import (
    AlgorithmRepository as DalAlgorithmRepository,
)
from Backend.Dal.repositories.article_repository import (
    ArticleRepository as DalArticleRepository,
)
from Backend.Dal.repositories.engagement_event_repository import (
    EngagementEventRepository as DalEngagementEventRepository,
)
from Backend.Dal.repositories.provider_repository import (
    ProviderRepository as DalProviderRepository,
)
from Backend.Dal.repositories.provider_source_repository import (
    ProviderSourceRepository as DalProviderSourceRepository,
)
from Backend.Dal.repositories.story_repository import (
    StoryRepository as DalStoryRepository,
)
from Backend.Dal.repositories.tag_repository import (
    TagRepository as DalTagRepository,
)
from Backend.Dal.repositories.user_repository import (
    UserRepository as DalUserRepository,
)
from Backend.Dal.repositories.weekly_summary_repository import WeeklySummaryRepository
from Backend.database import get_db
from Backend.Logic.ai_service import AIService
from Backend.Logic.algorithm_service import AlgorithmService
from Backend.Logic.article_service import ArticleService
from Backend.Logic.dashboard_service import DashboardService
from Backend.Logic.fallback_translator import FallbackTranslator
from Backend.Logic.fontys_client import FontysClient
from Backend.Logic.google_translate_client import GoogleTranslateClient
from Backend.Logic.groq_translator import GroqTranslator
from Backend.Logic.ollama_client import STORY_CONTEXT_TOKENS, OllamaClient
from Backend.Logic.ports.translator import Translator
from Backend.Logic.provider_service import ProviderService
from Backend.Logic.story_service import StoryService
from Backend.Logic.tag_service import TagService
from Backend.Logic.user_service import UserService
from Backend.Logic.weekly_summary_service import WeeklySummaryService

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------

DbSession = Annotated[
    Session,
    Depends(get_db),
]


def get_weekly_summary_service(db: DbSession) -> WeeklySummaryService:
    return WeeklySummaryService(WeeklySummaryRepository(db))


WeeklySummaryServiceDep = Annotated[
    WeeklySummaryService, Depends(get_weekly_summary_service)
]


def get_ai_service() -> AIService:
    settings = get_settings()
    if settings.ai_provider == "fontys":
        fontys = FontysClient(
            api_key=settings.fontys_api_key,
            model=settings.fontys_model,
            endpoint=settings.fontys_endpoint,
            timeout_seconds=settings.fontys_timeout_seconds,
        )
        return AIService(
            fontys.generate,
            max_story_prompt_bytes=settings.ask_nova_max_story_prompt_bytes,
            story_context_tokens=settings.fontys_story_context_tokens,
        )

    client = OllamaClient(
        base_url=settings.ollama_base_url,
        model=settings.ollama_model,
        timeout_seconds=settings.ollama_timeout_seconds,
    )
    return AIService(
        client.generate,
        generate_story=partial(client.generate, require_full_context=True),
        max_story_prompt_bytes=settings.ask_nova_max_story_prompt_bytes,
        story_context_tokens=STORY_CONTEXT_TOKENS,
    )


AIServiceDep = Annotated[AIService, Depends(get_ai_service)]


# ---------------------------------------------------------------------------
# Article
# ---------------------------------------------------------------------------


def get_article_service(
    db: DbSession,
) -> ArticleService:
    return ArticleService(
        articles=DalArticleRepository(db),
        providers=DalProviderRepository(db),
    )


ArticleServiceDep = Annotated[
    ArticleService,
    Depends(get_article_service),
]


def get_dashboard_service(db: DbSession) -> DashboardService:
    return DashboardService(
        articles=DalArticleRepository(db),
    )


DashboardServiceDep = Annotated[
    DashboardService,
    Depends(get_dashboard_service),
]

# ---------------------------------------------------------------------------
# Provider
# ---------------------------------------------------------------------------


def get_provider_service(
    db: DbSession,
) -> ProviderService:
    return ProviderService(
        repository=DalProviderRepository(db),
        source_repository=DalProviderSourceRepository(db),
    )


ProviderServiceDep = Annotated[
    ProviderService,
    Depends(get_provider_service),
]

# ---------------------------------------------------------------------------
# Story
# ---------------------------------------------------------------------------


@lru_cache
def _build_translator() -> Translator:
    """One shared translator for the whole app, so it remembers between
    requests that Google is out of quota.

    Google is the main translator and Groq the backup. Whichever has no key
    is left out; with neither, Google's "not configured" error is kept.
    """
    settings = get_settings()
    translators: list[tuple[str, Translator]] = []

    if (settings.google_translate_api_key or "").strip():
        translators.append(
            (
                "google",
                GoogleTranslateClient(
                    api_key=settings.google_translate_api_key,
                    timeout_seconds=settings.google_translate_timeout_seconds,
                ),
            )
        )

    groq_key = (
        settings.groq_api_key.get_secret_value().strip()
        if settings.groq_api_key
        else ""
    )
    if groq_key:
        translators.append(("groq", GroqTranslator(api_key=groq_key)))

    if not translators:
        return GoogleTranslateClient(api_key=None)
    if len(translators) == 1:
        return translators[0][1]

    return FallbackTranslator(
        translators,
        cooldown_seconds=settings.translate_backup_cooldown_seconds,
    )


def get_translator() -> Translator:
    return _build_translator()


def get_story_service(
    db: DbSession,
    translator: Annotated[Translator, Depends(get_translator)],
) -> StoryService:
    return StoryService(
        stories=DalStoryRepository(db),
        articles=DalArticleRepository(db),
        tags=DalTagRepository(db),
        translator=translator,
    )


StoryServiceDep = Annotated[
    StoryService,
    Depends(get_story_service),
]


# ---------------------------------------------------------------------------
# Tag
# ---------------------------------------------------------------------------


def get_tag_service(
    db: DbSession,
) -> TagService:
    return TagService(tags=DalTagRepository(db))


TagServiceDep = Annotated[
    TagService,
    Depends(get_tag_service),
]


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------


def get_user_service(
    db: DbSession,
) -> UserService:
    return UserService(
        users=DalUserRepository(db),
        tags=DalTagRepository(db),
        events=DalEngagementEventRepository(db),
        stories=DalStoryRepository(db),
        articles=DalArticleRepository(db),
        algorithm=DalAlgorithmRepository(db),
    )


UserServiceDep = Annotated[
    UserService,
    Depends(get_user_service),
]


# ---------------------------------------------------------------------------
# Algorithm ("For you")
# ---------------------------------------------------------------------------


def get_algorithm_service(
    db: DbSession,
) -> AlgorithmService:
    return AlgorithmService(
        algorithm=DalAlgorithmRepository(db),
        users=DalUserRepository(db),
    )


AlgorithmServiceDep = Annotated[
    AlgorithmService,
    Depends(get_algorithm_service),
]
