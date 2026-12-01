import uuid
from datetime import datetime
from typing import Annotated, Any

from pydantic import (
    AliasChoices,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from Backend.Logic.domain.story_reaction import Reaction
from Backend.Presentation.schemas.common import ORMModel, TagRead

# Tag names as in GET /tags. Tags live in the database and can be renamed
# (e.g. "World" -> "Social Issues"), so they are not hardcoded here.
TopicName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


# Onboarding asks for at most this many liked and this many disliked topics.
MAX_TOPICS_PER_LIST = 3


class TopicPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid")

    liked: list[TopicName] = Field(default_factory=list)
    disliked: list[TopicName] = Field(default_factory=list)

    @model_validator(mode="after")
    def normalize_topics(self):
        self.liked = list(dict.fromkeys(self.liked))
        self.disliked = [
            topic for topic in dict.fromkeys(self.disliked) if topic not in self.liked
        ]
        if (
            len(self.liked) > MAX_TOPICS_PER_LIST
            or len(self.disliked) > MAX_TOPICS_PER_LIST
        ):
            raise ValueError(
                f"Pick at most {MAX_TOPICS_PER_LIST} liked and "
                f"{MAX_TOPICS_PER_LIST} disliked topics."
            )
        return self


class UserCreate(BaseModel):
    auth_provider: str = Field(min_length=1)
    auth_subject: str = Field(min_length=1)
    language: str | None = Field(default=None, max_length=5, examples=["nl"])
    preferences: TopicPreferences | None = None
    analytics_consent: bool = False


class UserUpdate(BaseModel):
    """Profile fields only. Consent has its own endpoint so it always gets a timestamp."""

    language: str | None = Field(default=None, max_length=5)
    preferences: TopicPreferences | None = None


class PreferencesUpdate(BaseModel):
    preferences: TopicPreferences


class OnboardingUpdate(BaseModel):
    onboarding_completed: bool


class ConsentUpdate(BaseModel):
    analytics_consent: bool


class UserRead(ORMModel):
    id: uuid.UUID
    language: str | None
    preferences: dict[str, Any] | None
    analytics_consent: bool
    consent_updated_at: datetime | None
    affinity_updated_at: datetime | None
    onboarding_completed: bool


class UserTagsUpdate(BaseModel):
    """The liked topics from onboarding, as tag IDs."""

    tag_ids: list[uuid.UUID] = Field(
        default_factory=list, max_length=MAX_TOPICS_PER_LIST
    )


class UserTagRead(ORMModel):
    tag: TagRead
    updated_at: datetime
    is_declared: bool
    score: float
    computed_at: datetime | None


class EngagementEventCreate(BaseModel):
    session_id: uuid.UUID
    story_id: uuid.UUID | None = None
    article_id: uuid.UUID | None = None
    event_type: str = Field(min_length=1, max_length=50, examples=["share"])
    occurred_at: datetime | None = None
    active_duration_ms: int | None = Field(default=None, ge=0)
    metadata: dict[str, Any] | None = None


class EngagementEventRead(ORMModel):
    id: uuid.UUID
    user_id: uuid.UUID | None
    session_id: uuid.UUID
    story_id: uuid.UUID | None
    article_id: uuid.UUID | None
    event_type: str
    occurred_at: datetime
    ingested_at: datetime
    active_duration_ms: int | None
    # The ORM attribute is event_metadata (see the model), the API field is metadata.
    metadata: dict[str, Any] | None = Field(
        validation_alias=AliasChoices("event_metadata", "metadata")
    )


class ReactionUpdate(BaseModel):
    reaction: Reaction


class StoryReactionRead(ORMModel):
    story_id: uuid.UUID
    reaction: Reaction
    updated_at: datetime
