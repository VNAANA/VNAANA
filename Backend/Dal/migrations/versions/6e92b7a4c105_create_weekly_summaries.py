"""Store weekly summaries and frozen story rankings."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "6e92b7a4c105"
down_revision = "2c8e5a914bd0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "weekly_summaries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("week_start", sa.DateTime(timezone=True), nullable=False),
        sa.Column("week_end", sa.DateTime(timezone=True), nullable=False),
        sa.Column("language", sa.String(5), nullable=False),
        sa.Column("title", sa.Text(), nullable=True),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("status", sa.String(), nullable=False, server_default="draft"),
        sa.Column("scoring_config", postgresql.JSONB(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint(
            "week_start", "language", name="uq_weekly_summaries_week_language"
        ),
        sa.CheckConstraint("week_end > week_start", name="ck_weekly_summaries_period"),
        sa.CheckConstraint(
            "status IN ('draft', 'published', 'failed')",
            name="ck_weekly_summaries_status",
        ),
    )
    op.create_table(
        "weekly_summary_stories",
        sa.Column(
            "summary_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("weekly_summaries.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "story_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("stories.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("rank", sa.Integer(), nullable=False),
        sa.Column("like_count", sa.Integer(), nullable=False),
        sa.Column("read_complete_count", sa.Integer(), nullable=False),
        sa.Column("popularity_score", sa.Integer(), nullable=False),
        sa.Column("source_title", sa.Text(), nullable=False),
        sa.Column("source_summary", sa.Text(), nullable=False),
        sa.UniqueConstraint(
            "summary_id", "rank", name="uq_weekly_summary_stories_rank"
        ),
        sa.CheckConstraint("rank > 0", name="ck_weekly_summary_stories_rank"),
        sa.CheckConstraint("like_count >= 0", name="ck_weekly_summary_stories_likes"),
        sa.CheckConstraint(
            "read_complete_count >= 0", name="ck_weekly_summary_stories_reads"
        ),
        sa.CheckConstraint(
            "popularity_score >= 0", name="ck_weekly_summary_stories_score"
        ),
    )
    op.create_index(
        "ix_weekly_summary_stories_story_id", "weekly_summary_stories", ["story_id"]
    )


def downgrade() -> None:
    op.drop_table("weekly_summary_stories")
    op.drop_table("weekly_summaries")
