import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, DateTime, String, UniqueConstraint, false
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from Backend.Dal.models.base import Base

if TYPE_CHECKING:
    from Backend.Dal.models.user_tag import UserTag


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint(
            "auth_provider", "auth_subject", name="uq_users_auth_identity"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    language: Mapped[str | None] = mapped_column(String(5))
    preferences: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    auth_provider: Mapped[str] = mapped_column(String, nullable=False)
    auth_subject: Mapped[str] = mapped_column(String, nullable=False)
    # Privacy by default: no consent until the user explicitly gives it.
    analytics_consent: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    consent_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    affinity_updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )
    onboarding_completed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    is_admin: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )

    tags: Mapped[list["UserTag"]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
