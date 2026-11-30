"""merge admin and story migrations

Revision ID: 54e3c4a02aa9
Revises: a91d6e3f802b, 5950e13eb3f2
Create Date: 2026-11-30 13:46:16.826290

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '54e3c4a02aa9'
down_revision: Union[str, Sequence[str], None] = ('a91d6e3f802b', '5950e13eb3f2')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
