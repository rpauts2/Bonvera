"""Add percentage-based CPS reward configuration to offers."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0010_percentage_rewards"
down_revision = "0009_admin_audit_events"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    columns = {column["name"] for column in inspect(bind).get_columns("offers")}
    if "reward_mode" not in columns:
        op.add_column("offers", sa.Column("reward_mode", sa.String(length=16), nullable=False, server_default="fixed"))
    if "user_share_percent" not in columns:
        op.add_column("offers", sa.Column("user_share_percent", sa.Numeric(5, 2), nullable=False, server_default="80"))


def downgrade():
    bind = op.get_bind()
    columns = {column["name"] for column in inspect(bind).get_columns("offers")}
    if "user_share_percent" in columns:
        op.drop_column("offers", "user_share_percent")
    if "reward_mode" in columns:
        op.drop_column("offers", "reward_mode")
