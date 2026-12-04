"""Make repeat-application limits configurable per offer, not per bank."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0011_offer_repeat_policy"
down_revision = "0010_percentage_rewards"
branch_labels = None
depends_on = None

def upgrade():
    if "max_per_user" not in {c["name"] for c in inspect(op.get_bind()).get_columns("offers")}:
        op.add_column("offers", sa.Column("max_per_user", sa.Integer(), nullable=False, server_default="1"))

def downgrade():
    if "max_per_user" in {c["name"] for c in inspect(op.get_bind()).get_columns("offers")}:
        op.drop_column("offers", "max_per_user")
