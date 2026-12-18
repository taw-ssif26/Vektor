"""designer_pdf_templates

Revision ID: b82cc91d04ef
Revises: a76bb3a088bb
Create Date: 2026-12-08 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b82cc91d04ef'
down_revision: Union[str, None] = 'a76bb3a088bb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = {c["name"] for c in inspector.get_columns("certificate_templates")}
    required_cols = {"background_asset_key", "background_asset_mime", "layout_config"}
    if required_cols.issubset(existing_cols):
        return

    with op.batch_alter_table("certificate_templates") as batch_op:
        if "background_asset_key" not in existing_cols:
            batch_op.add_column(sa.Column("background_asset_key", sa.String(length=512), nullable=True))
        if "background_asset_mime" not in existing_cols:
            batch_op.add_column(sa.Column("background_asset_mime", sa.String(length=64), nullable=True))
        if "layout_config" not in existing_cols:
            batch_op.add_column(
                sa.Column("layout_config", sa.JSON(), nullable=False, server_default=sa.text("'{}'"))
            )


def downgrade() -> None:
    with op.batch_alter_table("certificate_templates") as batch_op:
        batch_op.drop_column("layout_config")
        batch_op.drop_column("background_asset_mime")
        batch_op.drop_column("background_asset_key")
