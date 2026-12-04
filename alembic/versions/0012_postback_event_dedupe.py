"""Deduplicate repeated network callbacks by a stable event fingerprint."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0012_postback_event_dedupe"
down_revision = "0011_offer_repeat_policy"
branch_labels = None
depends_on = None

def upgrade():
    columns = {c["name"] for c in inspect(op.get_bind()).get_columns("postbacks")}
    if "event_key" not in columns:
        op.add_column("postbacks", sa.Column("event_key", sa.String(length=64), nullable=True))
    indexes = {i["name"] for i in inspect(op.get_bind()).get_indexes("postbacks")}
    if "ix_postbacks_event_key" not in indexes:
        op.create_index("ix_postbacks_event_key", "postbacks", ["event_key"], unique=True)

def downgrade():
    indexes = {i["name"] for i in inspect(op.get_bind()).get_indexes("postbacks")}
    if "ix_postbacks_event_key" in indexes:
        op.drop_index("ix_postbacks_event_key", table_name="postbacks")
    if "event_key" in {c["name"] for c in inspect(op.get_bind()).get_columns("postbacks")}:
        op.drop_column("postbacks", "event_key")
