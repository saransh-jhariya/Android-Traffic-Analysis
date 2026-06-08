"""
Findings router: CRUD, link/unlink requests.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.finding import Finding, finding_requests
from app.models.request import HttpRequest
from app.models.user import User
from app.schemas.finding import FindingCreate, FindingResponse, FindingUpdate
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/v1", tags=["findings"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _get_finding_or_404(finding_id: UUID, db: AsyncSession) -> Finding:
    result = await db.execute(select(Finding).where(Finding.id == finding_id))
    finding = result.scalar_one_or_none()
    if finding is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Finding not found"
        )
    return finding


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get(
    "/sessions/{session_id}/findings", response_model=list[FindingResponse]
)
async def list_findings(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all findings for a session with linked requests."""
    result = await db.execute(
        select(Finding)
        .where(Finding.session_id == session_id)
        .order_by(Finding.created_at.desc())
    )
    findings = result.scalars().all()
    return [FindingResponse.model_validate(f) for f in findings]


@router.post(
    "/sessions/{session_id}/findings",
    response_model=FindingResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_finding(
    session_id: UUID,
    body: FindingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new finding, optionally linking request IDs."""
    finding = Finding(
        session_id=session_id,
        title=body.title,
        severity=body.severity,
        description=body.description,
    )
    db.add(finding)
    await db.flush()

    # Link requests if provided
    if body.request_ids:
        for req_id in body.request_ids:
            result = await db.execute(
                select(HttpRequest).where(HttpRequest.id == req_id)
            )
            req = result.scalar_one_or_none()
            if req:
                finding.requests.append(req)
        await db.flush()

    await db.refresh(finding)
    return FindingResponse.model_validate(finding)


@router.get("/findings/{finding_id}", response_model=FindingResponse)
async def get_finding(
    finding_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single finding by ID with linked requests."""
    finding = await _get_finding_or_404(finding_id, db)
    return FindingResponse.model_validate(finding)


@router.patch("/findings/{finding_id}", response_model=FindingResponse)
async def update_finding(
    finding_id: UUID,
    body: FindingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update finding fields."""
    finding = await _get_finding_or_404(finding_id, db)

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(finding, field, value)

    await db.flush()
    await db.refresh(finding)
    return FindingResponse.model_validate(finding)


@router.delete("/findings/{finding_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_finding(
    finding_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a finding."""
    finding = await _get_finding_or_404(finding_id, db)
    await db.delete(finding)
    await db.flush()


@router.post("/findings/{finding_id}/requests", response_model=FindingResponse)
async def link_request(
    finding_id: UUID,
    body: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Link a request to a finding."""
    finding = await _get_finding_or_404(finding_id, db)

    request_id = body.get("request_id")
    if not request_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="request_id is required",
        )

    result = await db.execute(
        select(HttpRequest).where(HttpRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Request not found"
        )

    finding.requests.append(req)
    await db.flush()
    await db.refresh(finding)
    return FindingResponse.model_validate(finding)


@router.delete(
    "/findings/{finding_id}/requests/{request_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def unlink_request(
    finding_id: UUID,
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unlink a request from a finding."""
    await _get_finding_or_404(finding_id, db)

    await db.execute(
        delete(finding_requests).where(
            finding_requests.c.finding_id == finding_id,
            finding_requests.c.request_id == request_id,
        )
    )
    await db.flush()
