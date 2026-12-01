import uuid
from datetime import datetime, timezone
from typing import Any

from Backend.Logic.Algorithm.reactions import current_reactions
from Backend.Logic.domain.engagement_event import EngagementEvent
from Backend.Logic.domain.story_reaction import Reaction, StoryReaction
from Backend.Logic.domain.user import User
from Backend.Logic.exceptions import (
    ConflictError,
    ConsentRequiredError,
    NotFoundError,
)
from Backend.Logic.ports.algorithm_repository import AlgorithmRepository
from Backend.Logic.ports.article_repository import ArticleRepository
from Backend.Logic.ports.engagement_event_repository import (
    EngagementEventRepository,
)
from Backend.Logic.ports.story_repository import StoryRepository
from Backend.Logic.ports.tag_repository import TagRepository
from Backend.Logic.ports.user_repository import UserRepository

# "Since the beginning": list_events_since with this returns every event.
_EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)


class UserService:
    def __init__(
        self,
        users: UserRepository,
        tags: TagRepository,
        events: EngagementEventRepository,
        stories: StoryRepository,
        articles: ArticleRepository,
        algorithm: AlgorithmRepository,
    ):
        self.users = users
        self.tags = tags
        self.events = events
        self.stories = stories
        self.articles = articles
        self.algorithm = algorithm

    # ------------------------------------------------------------------
    # Users
    # ------------------------------------------------------------------

    def get_user(
        self,
        user_id: uuid.UUID,
    ) -> User:
        user = self.users.get(user_id)

        if user is None:
            raise NotFoundError("User", user_id)

        return user

    def create_user(
        self,
        data: dict[str, Any],
    ) -> User:
        if data.get("analytics_consent"):
            data["consent_updated_at"] = datetime.now(timezone.utc)

        return self.users.add(**data)

    def get_authenticated_user(self, subject: uuid.UUID) -> User:
        """Resolve an existing application profile without creating one on reads."""
        user = self.users.get_by_identity("supabase", str(subject))
        if user is None:
            raise NotFoundError("User", subject)
        return user

    def get_preferred_language(self, subject: uuid.UUID | None) -> str | None:
        """The signed-in user's chosen language, or None for anonymous users
        and users without a profile yet."""
        if subject is None:
            return None
        user = self.users.get_by_identity("supabase", str(subject))
        return user.language if user is not None else None

    def get_tracked_user_id(self, subject: uuid.UUID | None) -> uuid.UUID | None:
        """The signed-in user's id when their engagement is stored (analytics
        consent), else None: anonymous, no profile yet, or consent denied."""
        if subject is None:
            return None
        user = self.users.get_by_identity("supabase", str(subject))
        return user.id if user is not None and user.analytics_consent else None

    def get_or_create_authenticated_user(
        self,
        subject: uuid.UUID,
    ) -> User:
        return self.users.get_or_create_by_identity(
            auth_provider="supabase",
            auth_subject=str(subject),
        )

    def update_user(
        self,
        user_id: uuid.UUID,
        changes: dict[str, Any],
    ) -> User:
        user = self.get_user(user_id)
        self._check_onboarding_rules(user, changes)

        return self.users.update(
            user,
            **changes,
        )

    @staticmethod
    def _check_onboarding_rules(user: User, changes: dict[str, Any]) -> None:
        """Onboarding is the consent question (accept or deny) and then the
        topics. It can only be completed once consent was answered. Topics are
        picked once, in onboarding; after that they are fixed, and onboarding
        cannot be reopened."""
        if not user.onboarding_completed:
            if changes.get("onboarding_completed") and user.consent_updated_at is None:
                raise ConflictError(
                    "Answer the personalisation consent question before completing onboarding."
                )
            return
        if "preferences" in changes:
            raise ConflictError("Topics can only be chosen during onboarding.")
        if changes.get("onboarding_completed") is False:
            raise ConflictError("Onboarding has already been completed.")

    def set_consent(
        self,
        user_id: uuid.UUID,
        consent: bool,
    ) -> User:
        """Accept (True) or deny (False) personalisation. consent_updated_at
        records that the user answered, so a first "deny" is stored too."""
        user = self.get_user(user_id)
        changed = user.analytics_consent != consent

        if changed or user.consent_updated_at is None:
            user = self.users.update(
                user,
                analytics_consent=consent,
                consent_updated_at=datetime.now(timezone.utc),
            )

            if changed and not consent:
                # Consent went from on to off. Reactions and tag scores only
                # exist while consent is on, so this is exactly when there is
                self.algorithm.delete_algorithm_data(user_id)

        return user

    def delete_user(
        self,
        user_id: uuid.UUID,
    ) -> None:
        user = self.get_user(user_id)

        self.users.delete(user)

    # ------------------------------------------------------------------
    # Interests / user_tags
    # ------------------------------------------------------------------

    def get_tags(
        self,
        user_id: uuid.UUID,
    ) -> list[uuid.UUID]:
        self.get_user(user_id)

        return self.users.get_tag_ids(user_id)

    def set_tags(
        self,
        user_id: uuid.UUID,
        tag_ids: list[uuid.UUID],
    ) -> list[uuid.UUID]:
        user = self.get_user(user_id)
        if user.onboarding_completed:
            raise ConflictError("Topics can only be chosen during onboarding.")

        found = {tag.id for tag in self.tags.get_many(tag_ids)}

        missing = [tag_id for tag_id in tag_ids if tag_id not in found]

        if missing:
            raise NotFoundError(
                "Tag",
                ", ".join(map(str, missing)),
            )

        return self.users.replace_tags(
            user,
            tag_ids,
        )

    # ------------------------------------------------------------------
    # Engagement events
    # ------------------------------------------------------------------

    def log_event(
        self,
        user_id: uuid.UUID,
        data: dict[str, Any],
    ) -> EngagementEvent:
        user = self.get_user(user_id)

        if not user.analytics_consent:
            raise ConsentRequiredError("User has not given analytics consent")

        story_id = data.get("story_id")

        if story_id and self.stories.get(story_id) is None:
            raise NotFoundError(
                "Story",
                story_id,
            )

        article_id = data.get("article_id")

        if article_id and self.articles.get(article_id) is None:
            raise NotFoundError(
                "Article",
                article_id,
            )

        if data.get("occurred_at") is None:
            data.pop("occurred_at", None)

        if "metadata" in data:
            data["event_metadata"] = data.pop("metadata")

        return self.events.add(
            user_id=user_id,
            **data,
        )

    def list_events(
        self,
        user_id: uuid.UUID,
        limit: int,
        offset: int,
    ) -> list[EngagementEvent]:
        self.get_user(user_id)

        return self.events.list_for_user(
            user_id,
            limit=limit,
            offset=offset,
        )

    # ------------------------------------------------------------------
    # Reactions (design doc D2)
    # ------------------------------------------------------------------

    def list_reactions(self, user_id: uuid.UUID) -> list[StoryReaction]:
        """Every story the user currently likes or dislikes, so the app can show it again.

        Worked out from the like / dislike / reaction_removed engagement
        events (Algorithm/reactions.py), not from story_reactions. All of
        them, not only the last 30 days the algorithm counts: a story liked
        long ago is still liked.
        """
        self.get_user(user_id)

        return current_reactions(self.algorithm.list_events_since(user_id, _EPOCH))

    def set_reaction(
        self,
        user_id: uuid.UUID,
        story_id: uuid.UUID,
        reaction: Reaction,
    ) -> StoryReaction:
        user = self.get_user(user_id)

        # Same rule as events: no consent, nothing is stored (design doc D3).
        if not user.analytics_consent:
            raise ConsentRequiredError("User has not given analytics consent")

        if self.stories.get(story_id) is None:
            raise NotFoundError(
                "Story",
                story_id,
            )

        return self.algorithm.set_reaction(
            user_id,
            story_id,
            reaction,
            datetime.now(timezone.utc),
        )

    def remove_reaction(
        self,
        user_id: uuid.UUID,
        story_id: uuid.UUID,
    ) -> None:
        # No consent check: removing data is always allowed.
        self.get_user(user_id)

        self.algorithm.delete_reaction(
            user_id,
            story_id,
        )
