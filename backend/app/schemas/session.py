"""
Session schemas for create, update, response, and stats.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class SessionCreate(BaseModel):
    """Schema for creating a new analysis session."""

    name: str
    app_name: str | None = None
    app_version: str | None = None
    apk_hash: str | None = None
    android_ver: str | None = None


class SessionUpdate(BaseModel):
    """Schema for updating an existing session."""

    name: str | None = None
    app_name: str | None = None
    app_version: str | None = None
    apk_hash: str | None = None
    android_ver: str | None = None
    status: str | None = None


class SessionResponse(BaseModel):
    """Session response with request/finding counts."""

    id: UUID
    user_id: UUID
    name: str
    app_name: str | None = None
    app_version: str | None = None
    apk_hash: str | None = None
    android_ver: str | None = None
    status: str
    created_at: datetime
    updated_at: datetime
    request_count: int = 0
    finding_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class SessionStats(BaseModel):
    """Aggregated statistics for a session."""

    total_requests: int
    total_findings: int
    tracker_count: int
    tracker_percentage: float
    top_hosts: list[dict]
    methods_breakdown: list[dict]
    status_codes_breakdown: list[dict]
