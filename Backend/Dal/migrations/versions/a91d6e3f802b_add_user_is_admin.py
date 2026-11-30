"""Add a non-null administrator flag, false for existing and new users."""

from alembic import op
import sqlalchemy as sa

revision = "a91d6e3f802b"
down_revision = "f2b8d4c07a15"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("is_admin", sa.Boolean(), nullable=False,
                                    server_default=sa.false()))


def downgrade() -> None:
    op.drop_column("users", "is_admin")
