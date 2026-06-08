"""Initial schema — all tables and indexes.

Revision ID: 001_initial
Revises: None
Create Date: 2026-06-07
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY

revision: str = "001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users
    op.create_table(
        "users",
        sa.Column("id", UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("username", sa.String(64), unique=True, nullable=False),
        sa.Column("password_hash", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Sessions
    op.create_table(
        "sessions",
        sa.Column("id", UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("app_name", sa.String(255), nullable=True),
        sa.Column("app_version", sa.String(64), nullable=True),
        sa.Column("apk_hash", sa.String(128), nullable=True),
        sa.Column("android_ver", sa.String(32), nullable=True),
        sa.Column("status", sa.String(32), server_default="active"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Requests
    op.create_table(
        "requests",
        sa.Column("id", UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("session_id", UUID(as_uuid=True), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("method", sa.String(16), nullable=False),
        sa.Column("scheme", sa.String(8), nullable=True),
        sa.Column("host", sa.String(512), nullable=True),
        sa.Column("path", sa.Text, nullable=True),
        sa.Column("query", sa.Text, nullable=True),
        sa.Column("request_headers", JSONB, nullable=True),
        sa.Column("request_body", sa.Text, nullable=True),
        sa.Column("status_code", sa.Integer, nullable=True),
        sa.Column("response_headers", JSONB, nullable=True),
        sa.Column("response_body", sa.Text, nullable=True),
        sa.Column("content_type", sa.String(128), nullable=True),
        sa.Column("is_tls", sa.Boolean, server_default=sa.text("true")),
        sa.Column("tags", ARRAY(sa.Text), nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
        sa.Column("is_tracker", sa.Boolean, server_default=sa.text("false")),
        sa.Column("tracker_name", sa.String(128), nullable=True),
        sa.Column("tracker_category", sa.String(64), nullable=True),
        sa.Column("captured_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Findings
    op.create_table(
        "findings",
        sa.Column("id", UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("session_id", UUID(as_uuid=True), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("severity", sa.String(16), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("status", sa.String(32), server_default="open"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Finding-Request many-to-many
    op.create_table(
        "finding_requests",
        sa.Column("finding_id", UUID(as_uuid=True), sa.ForeignKey("findings.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("request_id", UUID(as_uuid=True), sa.ForeignKey("requests.id", ondelete="CASCADE"), primary_key=True),
    )

    # Reports
    op.create_table(
        "reports",
        sa.Column("id", UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("session_id", UUID(as_uuid=True), sa.ForeignKey("sessions.id"), nullable=True),
        sa.Column("title", sa.String(255), nullable=True),
        sa.Column("format", sa.String(16), nullable=True),
        sa.Column("file_path", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Indexes
    op.create_index("idx_requests_session", "requests", ["session_id"])
    op.create_index("idx_requests_host", "requests", ["host"])
    op.create_index("idx_requests_tags", "requests", ["tags"], postgresql_using="gin")
    op.create_index("idx_requests_tracker", "requests", ["is_tracker"])
    op.create_index("idx_findings_session", "findings", ["session_id"])
    op.create_index("idx_findings_severity", "findings", ["severity"])


def downgrade() -> None:
    op.drop_index("idx_findings_severity")
    op.drop_index("idx_findings_session")
    op.drop_index("idx_requests_tracker")
    op.drop_index("idx_requests_tags")
    op.drop_index("idx_requests_host")
    op.drop_index("idx_requests_session")
    op.drop_table("finding_requests")
    op.drop_table("reports")
    op.drop_table("findings")
    op.drop_table("requests")
    op.drop_table("sessions")
    op.drop_table("users")
