"""
Celery task for generating analysis reports.

Fetches session data, findings, and requests, then delegates to the
appropriate report generator (PDF, Markdown, or JSON).
"""

import logging
import os
import uuid

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session as DbSession, sessionmaker

from app.config import settings
from app.models.finding import Finding, finding_requests
from app.models.report import Report
from app.models.request import HttpRequest
from app.models.session import AnalysisSession
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


def _serialize_session(session: AnalysisSession) -> dict:
    """Serialize a session ORM object to dict."""
    return {
        "name": session.name,
        "app_name": session.app_name,
        "app_version": session.app_version,
        "apk_hash": session.apk_hash,
        "android_ver": session.android_ver,
        "status": session.status,
    }


def _serialize_request(req: HttpRequest) -> dict:
    """Serialize a request ORM object to dict."""
    return {
        "id": str(req.id),
        "method": req.method,
        "scheme": req.scheme,
        "host": req.host,
        "path": req.path,
        "query": req.query,
        "status_code": req.status_code,
        "content_type": req.content_type,
        "is_tls": req.is_tls,
        "is_tracker": req.is_tracker,
        "tracker_name": req.tracker_name,
        "tracker_category": req.tracker_category,
        "tags": req.tags,
    }


def _serialize_finding(finding: Finding, include_requests: bool) -> dict:
    """Serialize a finding ORM object to dict."""
    data = {
        "id": str(finding.id),
        "title": finding.title,
        "severity": finding.severity,
        "description": finding.description,
        "status": finding.status,
    }
    if include_requests and finding.requests:
        data["requests"] = [_serialize_request(r) for r in finding.requests]
    return data


@celery_app.task(name="app.tasks.generate_report", bind=True)
def generate_report(
    self,
    report_id: str,
    session_id: str,
    report_format: str,
    finding_ids: list[str] | None = None,
    include_requests: bool = True,
) -> dict:
    """Generate an analysis report.

    Args:
        report_id: UUID of the report record.
        session_id: UUID of the analysis session.
        report_format: Output format (pdf, markdown, json).
        finding_ids: Optional list of specific finding IDs to include.
        include_requests: Whether to include request evidence.

    Returns:
        Summary dict with file path.
    """
    engine = create_engine(settings.SYNC_DATABASE_URL, pool_pre_ping=True)
    SessionLocal = sessionmaker(bind=engine)

    with SessionLocal() as db:
        # Fetch session
        session = db.execute(
            select(AnalysisSession).where(
                AnalysisSession.id == uuid.UUID(session_id)
            )
        ).scalar_one_or_none()

        if not session:
            logger.error("Session %s not found", session_id)
            return {"error": "Session not found"}

        # Fetch findings
        findings_query = select(Finding).where(Finding.session_id == uuid.UUID(session_id))
        if finding_ids:
            findings_query = findings_query.where(
                Finding.id.in_([uuid.UUID(fid) for fid in finding_ids])
            )
        findings = db.execute(findings_query).scalars().all()

        # Fetch requests
        requests_list = []
        if include_requests:
            reqs = db.execute(
                select(HttpRequest)
                .where(HttpRequest.session_id == uuid.UUID(session_id))
                .order_by(HttpRequest.created_at)
            ).scalars().all()
            requests_list = [_serialize_request(r) for r in reqs]

        # Compute stats
        total_requests = len(requests_list) if include_requests else db.execute(
            select(HttpRequest).where(HttpRequest.session_id == uuid.UUID(session_id))
        ).scalars().all().__len__()
        tracker_count = sum(1 for r in requests_list if r.get("is_tracker")) if include_requests else 0

        # Build report data
        report_data = {
            "title": db.execute(
                select(Report.title).where(Report.id == uuid.UUID(report_id))
            ).scalar() or "Analysis Report",
            "session": _serialize_session(session),
            "findings": [_serialize_finding(f, include_requests) for f in findings],
            "requests": requests_list,
            "include_requests": include_requests,
            "stats": {
                "total_findings": len(findings),
                "total_requests": total_requests,
                "tracker_count": tracker_count,
                "tracker_percentage": round(
                    (tracker_count / total_requests * 100) if total_requests > 0 else 0, 2
                ),
            },
        }

        # Generate report file
        os.makedirs("reports", exist_ok=True)
        extensions = {"pdf": "pdf", "markdown": "md", "json": "json"}
        ext = extensions.get(report_format, "txt")
        output_path = os.path.join("reports", f"{report_id}.{ext}")

        if report_format == "pdf":
            from app.services.reporting.pdf import PDFReportGenerator
            PDFReportGenerator().generate(report_data, output_path)
        elif report_format == "markdown":
            from app.services.reporting.markdown import MarkdownReportGenerator
            MarkdownReportGenerator().generate(report_data, output_path)
        elif report_format == "json":
            from app.services.reporting.json_export import JSONReportGenerator
            JSONReportGenerator().generate(report_data, output_path)
        else:
            logger.error("Unknown report format: %s", report_format)
            return {"error": f"Unknown format: {report_format}"}

        # Update report record with file path
        report = db.execute(
            select(Report).where(Report.id == uuid.UUID(report_id))
        ).scalar_one_or_none()
        if report:
            report.file_path = output_path
            db.commit()

        logger.info("Report %s generated: %s", report_id, output_path)
        return {
            "report_id": report_id,
            "file_path": output_path,
            "format": report_format,
        }
