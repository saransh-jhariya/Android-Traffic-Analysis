"""
HTTP request schemas for response, pagination, and updates.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RequestResponse(BaseModel):
    """Full HTTP request/response data."""

    id: UUID
    session_id: UUID
    method: str
    scheme: str | None = None
    host: str
    path: str | None = None
    query: str | None = None
    request_headers: dict | None = None
    request_body: str | None = None
    status_code: int | None = None
    response_headers: dict | None = None
    response_body: str | None = None
    content_type: str | None = None
    is_tls: bool = True
    tags: list[str] | None = None
    notes: str | None = None
    is_tracker: bool = False
    tracker_name: str | None = None
    tracker_category: str | None = None
    captured_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RequestListResponse(BaseModel):
    """Paginated list of requests."""

    items: list[RequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TagUpdate(BaseModel):
    """Update request tags."""

    tags: list[str]


class NoteUpdate(BaseModel):
    """Update request notes."""

    notes: str
