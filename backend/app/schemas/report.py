"""
Report schemas for create and response.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ReportCreate(BaseModel):
    """Schema for creating a new report."""

    title: str
    format: str
    finding_ids: list[UUID] | None = None
    include_requests: bool = True


class ReportResponse(BaseModel):
    """Report response with download URL."""

    id: UUID
    session_id: UUID
    title: str
    format: str
    file_path: str | None = None
    created_at: datetime
    download_url: str | None = None

    model_config = ConfigDict(from_attributes=True)
