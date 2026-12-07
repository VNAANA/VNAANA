"""Move legacy reactions to events and add the provider enabled flag."""

import sqlalchemy as sa
from alembic import op

revision = "9d2a6f84b017"
down_revision = "54e3c4a02aa9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Block writes during the copy so no legacy reaction is lost before DROP.
    op.execute("LOCK TABLE story_reactions, engagement_events IN ACCESS EXCLUSIVE MODE")
    op.execute("""
        INSERT INTO engagement_events
            (id, user_id, session_id, story_id, event_type, occurred_at, ingested_at)
        SELECT gen_random_uuid(), r.user_id, gen_random_uuid(), r.story_id,
               r.reaction, r.updated_at, r.updated_at
        FROM story_reactions r
        WHERE NOT EXISTS (
            SELECT 1 FROM engagement_events e
            WHERE e.user_id = r.user_id AND e.story_id = r.story_id
              AND e.event_type IN ('like', 'dislike', 'reaction_removed')
              AND e.occurred_at >= r.updated_at
        )
    """)
    op.drop_table("story_reactions")
    op.add_column(
        "providers",
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade() -> None:
    op.create_table(
        "story_reactions",
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("story_id", sa.UUID(), nullable=False),
        sa.Column("reaction", sa.String(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint(
            "reaction IN ('like', 'dislike')", name="ck_story_reactions_reaction"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["story_id"], ["stories.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id", "story_id"),
    )
    op.execute("""
        INSERT INTO story_reactions (user_id, story_id, reaction, updated_at)
        SELECT user_id, story_id, event_type, occurred_at FROM (
            SELECT DISTINCT ON (user_id, story_id)
                user_id, story_id, event_type, occurred_at
            FROM engagement_events
            WHERE user_id IS NOT NULL AND story_id IS NOT NULL
              AND event_type IN ('like', 'dislike', 'reaction_removed')
            ORDER BY user_id, story_id, occurred_at DESC, ingested_at DESC, id DESC
        ) latest WHERE event_type IN ('like', 'dislike')
    """)
    op.drop_column("providers", "is_enabled")
