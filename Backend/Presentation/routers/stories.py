"""/stories endpoints. Plain `def` on purpose, see routers/users.py."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Query, status

from Backend.Logic.domain.story import StoryStatus
from Backend.Presentation.auth import AuthenticatedSubject, OptionalSubject
from Backend.Presentation.dependencies import (
    AlgorithmServiceDep,
    StoryServiceDep,
    UserServiceDep,
)
from Backend.Presentation.schemas.feed import FeedRead
from Backend.Presentation.schemas.stories import (
    StoryArticleLink,
    StoryArticleRead,
    StoryArticlesPageRead,
    StoryCardRead,
    StoryCreate,
    StoryRead,
    StoryTagsUpdate,
    StoryUpdate,
)

router = APIRouter(prefix="/stories", tags=["stories"])


@router.get("/{story_id}/articles", response_model=StoryArticlesPageRead)
def get_story_articles(
    story_id: uuid.UUID,
    service: StoryServiceDep,
    limit: int = Query(20, ge=0, le=100),
    offset: int = Query(0, ge=0),
):
    return service.list_articles(story_id, limit=limit, offset=offset)


@router.get("", response_model=list[StoryCardRead])
def list_stories(
    service: StoryServiceDep,
    users: UserServiceDep,
    subject: OptionalSubject,
    status_filter: StoryStatus | None = Query(
        StoryStatus.published,
        alias="status",
    ),
    tag_id: list[uuid.UUID] | None = Query(
        None,
        max_length=50,
        description="Repeat to filter by several tags: stories with any of them.",
    ),
    q: str | None = Query(
        None,
        max_length=100,
        description="Words that must all appear in the title. With tag_id, only those tags' stories are searched.",
    ),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    hide_seen: bool = Query(
        False,
        description=(
            "Signed in with analytics consent: leave out stories the user already "
            "viewed (a story_seen event since the story's last update). Ignored "
            "otherwise."
        ),
    ),
    seen_before: datetime | None = Query(
        None,
        description=(
            "With hide_seen: only views before this time count. Send the time the "
            "list was started, so views while scrolling don't shift later pages."
        ),
    ),
):
    """Signed in: stories the user translated earlier are shown translated
    (see POST /stories/{id}/translation). Signed out: the original stories."""
    return service.list_stories(
        status=status_filter,
        tag_ids=tag_id,
        q=q,
        limit=limit,
        offset=offset,
        language=users.get_preferred_language(subject),
        hide_seen_by=users.get_tracked_user_id(subject) if hide_seen else None,
        seen_before=seen_before,
    )


# Must stay above GET /{story_id}: FastAPI matches routes in order, and
# "for-you" would otherwise be parsed as a story id (422).
@router.get("/for-you", response_model=FeedRead)
def get_for_you(
    service: AlgorithmServiceDep,
    stories: StoryServiceDep,
    subject: AuthenticatedSubject,
    users: UserServiceDep,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """The personal feed. Stories already translated into the user's profile
    language are shown translated; the rest stay in the original language."""
    user = users.get_authenticated_user(subject)
    return stories.with_feed_translations(
        stories.with_cards(
            service.get_feed(
                user.id,
                limit=limit,
                offset=offset,
            )
        ),
        user.language,
    )


@router.post(
    "",
    response_model=StoryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_story(
    body: StoryCreate,
    service: StoryServiceDep,
):
    return service.create_story(
        body.model_dump(),
    )


@router.get("/{story_id}", response_model=StoryRead)
def get_story(
    story_id: uuid.UUID,
    service: StoryServiceDep,
    users: UserServiceDep,
    subject: OptionalSubject,
):
    """Signed in: the story with its saved translation into the user's
    profile language, if it has one. Signed out: the original story."""
    language = users.get_preferred_language(subject)
    return service.get_story_in_language(story_id, language)


@router.post(
    "/{story_id}/translation",
    response_model=StoryCardRead,
    responses={
        503: {"description": "The translation service failed; nothing was saved"},
    },
)
def translate_story(
    story_id: uuid.UUID,
    service: StoryServiceDep,
    users: UserServiceDep,
    subject: AuthenticatedSubject,
):
    """The post's Translate button: translates the story (title, summary,
    context) and its lead article's description into the user's profile
    language, saves it, and returns the translated card. Text that was
    translated before is not sent to Google again."""
    user = users.get_authenticated_user(subject)
    return service.translate_story(story_id, user.language)


@router.patch("/{story_id}", response_model=StoryRead)
def update_story(
    story_id: uuid.UUID,
    body: StoryUpdate,
    service: StoryServiceDep,
):
    return service.update_story(
        story_id,
        body.model_dump(exclude_unset=True),
    )


@router.put("/{story_id}/tags", response_model=StoryRead)
def set_story_tags(
    story_id: uuid.UUID,
    body: StoryTagsUpdate,
    service: StoryServiceDep,
):
    tag_data = {tag.tag_id: tag.relevance_score for tag in body.tags}

    return service.set_tags(
        story_id,
        tag_data,
    )


@router.post(
    "/{story_id}/articles",
    response_model=StoryArticleRead,
    status_code=status.HTTP_201_CREATED,
)
def link_article(
    story_id: uuid.UUID,
    body: StoryArticleLink,
    service: StoryServiceDep,
):
    return service.link_article(
        story_id,
        body.article_id,
        body.similarity_score,
        body.is_primary,
    )


@router.delete(
    "/{story_id}/articles/{article_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def unlink_article(
    story_id: uuid.UUID,
    article_id: uuid.UUID,
    service: StoryServiceDep,
):
    service.unlink_article(
        story_id,
        article_id,
    )
