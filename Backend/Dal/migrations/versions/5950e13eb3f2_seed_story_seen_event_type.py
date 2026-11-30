"""Seed the story_seen event type.

The frontend sends story_seen as soon as a story's card is on screen. It only
takes the story out of "For you" from the next hour on
(Logic/Algorithm/checked_off.py); it says nothing about interest, so it is
not in Logic/Algorithm/scoring.py EVENT_WEIGHTS and its weight here is 0.
POST /users/{user_id}/events only accepts types listed in event_weights.

Revision ID: 5950e13eb3f2
Revises: f2b8d4c07a15
Create Date: 2026-11-30

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import insert

revision: str = "5950e13eb3f2"
down_revision: Union[str, Sequence[str], None] = "f2b8d4c07a15"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Insert the type; an existing row keeps its weight."""
    event_weights = sa.table(
        "event_weights",
        sa.column("event_type", sa.String()),
        sa.column("weight", sa.Numeric(6, 2)),
    )
    op.execute(
        insert(event_weights)
        .values([{"event_type": "story_seen", "weight": 0}])
        .on_conflict_do_nothing(index_elements=["event_type"])
    )


def downgrade() -> None:
    """Keep the row: stored events reference it."""
    pass
