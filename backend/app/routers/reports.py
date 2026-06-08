"""
Reports router: create (dispatch generation), list, download.
"""

import os
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.report import Report
from app.models.user import User
from app.schemas.report import ReportCreate, ReportResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/v1", tags=["reports"])


def _report_to_response(report: Report) -> ReportResponse:
    """Convert a Report ORM object to a response schema."""
    download_url = (
        f"/api/v1/reports/{report.id}/download" if report.file_path else None
    )
    return ReportResponse(
        id=report.id,
        session_id=report.session_id,
        title=report.title,
        format=report.format,
        file_path=report.file_path,
        created_at=report.created_at,
        download_url=download_url,
    )


@router.post(
    "/sessions/{session_id}/reports",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_report(
    session_id: UUID,
    body: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a report record and dispatch the Celery generation task."""
    report = Report(
        session_id=session_id,
        title=body.title,
        format=body.format,
    )
    db.add(report)
    await db.flush()
    await db.refresh(report)

    # Dispatch Celery task
    from app.tasks.generate_report import generate_report

    generate_report.delay(
        str(report.id),
        str(session_id),
        body.format,
        [str(fid) for fid in body.finding_ids] if body.finding_ids else None,
        body.include_requests,
    )

    return _report_to_response(report)


@router.get("/sessions/{session_id}/reports", response_model=list[ReportResponse])
async def list_reports(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all reports for a session."""
    result = await db.execute(
        select(Report)
        .where(Report.session_id == session_id)
        .order_by(Report.created_at.desc())
    )
    reports = result.scalars().all()
    return [_report_to_response(r) for r in reports]


@router.get("/reports/{report_id}/download")
async def download_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download a generated report file."""
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Report not found"
        )
    if not report.file_path or not os.path.exists(report.file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report file not available yet",
        )

    # Determine media type
    media_types = {
        "pdf": "application/pdf",
        "markdown": "text/markdown",
        "json": "application/json",
    }
    media_type = media_types.get(report.format, "application/octet-stream")

    return FileResponse(
        path=report.file_path,
        media_type=media_type,
        filename=os.path.basename(report.file_path),
    )
