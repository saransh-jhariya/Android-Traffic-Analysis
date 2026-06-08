"""
Finding schemas for create, update, and response.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.request import RequestResponse


class FindingCreate(BaseModel):
    """Schema for creating a new finding."""

    title: str
    severity: str
    description: str | None = None
    request_ids: list[UUID] | None = None


class FindingUpdate(BaseModel):
    """Schema for updating an existing finding."""

    title: str | None = None
    severity: str | None = None
    description: str | None = None
    status: str | None = None


class FindingResponse(BaseModel):
    """Finding response with optional linked requests."""

    id: UUID
    session_id: UUID
    title: str
    severity: str
    description: str | None = None
    status: str
    created_at: datetime
    updated_at: datetime
    requests: list[RequestResponse] | None = None

    model_config = ConfigDict(from_attributes=True)
