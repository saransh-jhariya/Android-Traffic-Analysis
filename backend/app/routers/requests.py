"""
Requests router: list with filters, get, update tags/notes.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.request import HttpRequest
from app.models.user import User
from app.schemas.request import (
    NoteUpdate,
    RequestListResponse,
    RequestResponse,
    TagUpdate,
)
from app.utils.auth import get_current_user
from app.utils.pagination import PaginationParams, paginate

router = APIRouter(prefix="/api/v1", tags=["requests"])


@router.get("/sessions/{session_id}/requests", response_model=RequestListResponse)
async def list_requests(
    session_id: UUID,
    method: str | None = Query(None, description="Filter by HTTP method"),
    host: str | None = Query(None, description="Filter by host"),
    tag: str | None = Query(None, description="Filter by tag"),
    status_code: int | None = Query(None, description="Filter by status code"),
    search: str | None = Query(None, description="Search in host, path, request body"),
    is_tracker: bool | None = Query(None, description="Filter by tracker status"),
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List requests for a session with optional filters and pagination."""
    query = select(HttpRequest).where(HttpRequest.session_id == session_id)

    # Apply filters
    if method:
        query = query.where(HttpRequest.method == method.upper())
    if host:
        query = query.where(HttpRequest.host.ilike(f"%{host}%"))
    if tag:
        query = query.where(HttpRequest.tags.any(tag))
    if status_code is not None:
        query = query.where(HttpRequest.status_code == status_code)
    if is_tracker is not None:
        query = query.where(HttpRequest.is_tracker.is_(is_tracker))
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                HttpRequest.host.ilike(search_pattern),
                HttpRequest.path.ilike(search_pattern),
                HttpRequest.request_body.ilike(search_pattern),
            )
        )

    query = query.order_by(HttpRequest.created_at.desc())

    result = await paginate(query, db, pagination)
    return RequestListResponse(
        items=[RequestResponse.model_validate(item) for item in result["items"]],
        total=result["total"],
        page=result["page"],
        page_size=result["page_size"],
        total_pages=result["total_pages"],
    )


@router.get("/requests/{request_id}", response_model=RequestResponse)
async def get_request(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single request by ID with all fields."""
    result = await db.execute(
        select(HttpRequest).where(HttpRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Request not found"
        )
    return RequestResponse.model_validate(req)


@router.patch("/requests/{request_id}/tags", response_model=RequestResponse)
async def update_tags(
    request_id: UUID,
    body: TagUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the tags array on a request."""
    result = await db.execute(
        select(HttpRequest).where(HttpRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Request not found"
        )
    req.tags = body.tags
    await db.flush()
    await db.refresh(req)
    return RequestResponse.model_validate(req)


@router.patch("/requests/{request_id}/notes", response_model=RequestResponse)
async def update_notes(
    request_id: UUID,
    body: NoteUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the notes text on a request."""
    result = await db.execute(
        select(HttpRequest).where(HttpRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Request not found"
        )
    req.notes = body.notes
    await db.flush()
    await db.refresh(req)
    return RequestResponse.model_validate(req)
