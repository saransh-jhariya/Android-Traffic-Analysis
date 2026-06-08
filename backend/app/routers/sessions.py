"""
Sessions router: CRUD, import, and stats.
"""

import os
import tempfile
import uuid as uuid_mod
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.finding import Finding
from app.models.request import HttpRequest
from app.models.session import AnalysisSession
from app.models.user import User
from app.schemas.session import (
    SessionCreate,
    SessionResponse,
    SessionStats,
    SessionUpdate,
)
from app.utils.auth import get_current_user
from app.utils.pagination import PaginationParams

router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _get_session_or_404(
    session_id: UUID,
    user: User,
    db: AsyncSession,
) -> AnalysisSession:
    """Fetch a session owned by user or raise 404."""
    result = await db.execute(
        select(AnalysisSession).where(
            AnalysisSession.id == session_id,
            AnalysisSession.user_id == user.id,
        )
    )
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return session


async def _session_to_response(session: AnalysisSession, db: AsyncSession) -> dict:
    """Build response dict with request/finding counts."""
    req_count = await db.execute(
        select(func.count()).where(HttpRequest.session_id == session.id)
    )
    find_count = await db.execute(
        select(func.count()).where(Finding.session_id == session.id)
    )
    data = {
        "id": session.id,
        "user_id": session.user_id,
        "name": session.name,
        "app_name": session.app_name,
        "app_version": session.app_version,
        "apk_hash": session.apk_hash,
        "android_ver": session.android_ver,
        "status": session.status,
        "created_at": session.created_at,
        "updated_at": session.updated_at,
        "request_count": req_count.scalar() or 0,
        "finding_count": find_count.scalar() or 0,
    }
    return data


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/", response_model=list[SessionResponse])
async def list_sessions(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all sessions for the current user with pagination."""
    query = (
        select(AnalysisSession)
        .where(AnalysisSession.user_id == current_user.id)
        .order_by(AnalysisSession.created_at.desc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    )
    result = await db.execute(query)
    sessions = result.scalars().all()

    responses = []
    for s in sessions:
        data = await _session_to_response(s, db)
        responses.append(SessionResponse(**data))
    return responses


@router.post("/", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    body: SessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new analysis session."""
    session = AnalysisSession(
        user_id=current_user.id,
        name=body.name,
        app_name=body.app_name,
        app_version=body.app_version,
        apk_hash=body.apk_hash,
        android_ver=body.android_ver,
    )
    db.add(session)
    await db.flush()
    await db.refresh(session)
    data = await _session_to_response(session, db)
    return SessionResponse(**data)


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single session by ID."""
    session = await _get_session_or_404(session_id, current_user, db)
    data = await _session_to_response(session, db)
    return SessionResponse(**data)


@router.patch("/{session_id}", response_model=SessionResponse)
async def update_session(
    session_id: UUID,
    body: SessionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing session."""
    session = await _get_session_or_404(session_id, current_user, db)

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(session, field, value)

    await db.flush()
    await db.refresh(session)
    data = await _session_to_response(session, db)
    return SessionResponse(**data)


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a session and cascade-delete related requests/findings."""
    session = await _get_session_or_404(session_id, current_user, db)
    await db.delete(session)
    await db.flush()


@router.post("/{session_id}/import")
async def import_burp_xml(
    session_id: UUID,
    file: UploadFile,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a Burp Suite XML export and dispatch parsing task."""
    session = await _get_session_or_404(session_id, current_user, db)

    if not file.filename or not file.filename.endswith(".xml"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .xml files are accepted",
        )

    # Save uploaded file to temp path
    os.makedirs("uploads", exist_ok=True)
    temp_path = os.path.join("uploads", f"{uuid_mod.uuid4()}.xml")
    content = await file.read()
    with open(temp_path, "wb") as f:
        f.write(content)

    # Dispatch Celery task
    from app.tasks.parse_import import parse_burp_xml

    task = parse_burp_xml.delay(temp_path, str(session_id))

    return {"task_id": task.id, "status": "processing"}


@router.get("/{session_id}/stats", response_model=SessionStats)
async def get_session_stats(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Compute aggregated stats for a session."""
    session = await _get_session_or_404(session_id, current_user, db)

    # Total requests
    total_req_result = await db.execute(
        select(func.count()).where(HttpRequest.session_id == session_id)
    )
    total_requests = total_req_result.scalar() or 0

    # Total findings
    total_find_result = await db.execute(
        select(func.count()).where(Finding.session_id == session_id)
    )
    total_findings = total_find_result.scalar() or 0

    # Tracker count
    tracker_result = await db.execute(
        select(func.count()).where(
            HttpRequest.session_id == session_id,
            HttpRequest.is_tracker.is_(True),
        )
    )
    tracker_count = tracker_result.scalar() or 0
    tracker_percentage = (
        round((tracker_count / total_requests) * 100, 2)
        if total_requests > 0
        else 0.0
    )

    # Top 10 hosts by count
    top_hosts_result = await db.execute(
        select(HttpRequest.host, func.count().label("count"))
        .where(HttpRequest.session_id == session_id)
        .group_by(HttpRequest.host)
        .order_by(func.count().desc())
        .limit(10)
    )
    top_hosts = [{"host": row[0], "count": row[1]} for row in top_hosts_result.all()]

    # Method breakdown
    methods_result = await db.execute(
        select(HttpRequest.method, func.count().label("count"))
        .where(HttpRequest.session_id == session_id)
        .group_by(HttpRequest.method)
        .order_by(func.count().desc())
    )
    methods_breakdown = [
        {"method": row[0], "count": row[1]} for row in methods_result.all()
    ]

    # Status code breakdown
    status_result = await db.execute(
        select(HttpRequest.status_code, func.count().label("count"))
        .where(
            HttpRequest.session_id == session_id,
            HttpRequest.status_code.isnot(None),
        )
        .group_by(HttpRequest.status_code)
        .order_by(func.count().desc())
    )
    status_codes_breakdown = [
        {"status_code": row[0], "count": row[1]} for row in status_result.all()
    ]

    return SessionStats(
        total_requests=total_requests,
        total_findings=total_findings,
        tracker_count=tracker_count,
        tracker_percentage=tracker_percentage,
        top_hosts=top_hosts,
        methods_breakdown=methods_breakdown,
        status_codes_breakdown=status_codes_breakdown,
    )
