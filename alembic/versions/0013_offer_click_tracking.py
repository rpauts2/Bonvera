"""Track user-initiated outbound offer clicks."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0013_offer_click_tracking"
down_revision = "0012_postback_event_dedupe"
branch_labels = None
depends_on = None


def upgrade():
    tables = set(inspect(op.get_bind()).get_table_names())
    if "offer_clicks" not in tables:
        op.create_table(
            "offer_clicks",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("click_id", sa.String(length=32), nullable=False),
            sa.Column("app_id", sa.Integer(), sa.ForeignKey("apps.id"), nullable=False),
            sa.Column("user_id", sa.BigInteger(), nullable=False),
            sa.Column("offer_id", sa.Integer(), sa.ForeignKey("offers.id"), nullable=False),
            sa.Column("created", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        )
    indexes = {i["name"] for i in inspect(op.get_bind()).get_indexes("offer_clicks")}
    for name, column, unique in (
        ("ix_offer_clicks_click_id", "click_id", True),
        ("ix_offer_clicks_app_id", "app_id", False),
        ("ix_offer_clicks_user_id", "user_id", False),
        ("ix_offer_clicks_offer_id", "offer_id", False),
    ):
        if name not in indexes:
            op.create_index(name, "offer_clicks", [column], unique=unique)


def downgrade():
    indexes = {i["name"] for i in inspect(op.get_bind()).get_indexes("offer_clicks")}
    for name in ("ix_offer_clicks_click_id", "ix_offer_clicks_app_id",
                 "ix_offer_clicks_user_id", "ix_offer_clicks_offer_id"):
        if name in indexes:
            op.drop_index(name, table_name="offer_clicks")
    if "offer_clicks" in set(inspect(op.get_bind()).get_table_names()):
        op.drop_table("offer_clicks")
