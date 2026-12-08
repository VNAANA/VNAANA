"""Add an optional response code to articles."""

import sqlalchemy as sa
from alembic import op

revision = "2c8e5a914bd0"
down_revision = "9d2a6f84b017"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("articles", sa.Column("response_code", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("articles", "response_code")
