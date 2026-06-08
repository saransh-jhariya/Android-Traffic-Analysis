"""
PII (Personally Identifiable Information) detector.

Scans HTTP request data for common PII patterns such as email addresses,
phone numbers, device identifiers, GPS coordinates, and credit card numbers.
"""

import json
import logging
import re
import uuid

from sqlalchemy import create_engine, select, update
from sqlalchemy.orm import Session as DbSession, sessionmaker

from app.models.request import HttpRequest

logger = logging.getLogger(__name__)


class PIIDetector:
    """Detects PII patterns in HTTP request/response data."""

    # Compiled regex patterns for common PII types
    PATTERNS: dict[str, re.Pattern] = {
        "email": re.compile(
            r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", re.IGNORECASE
        ),
        "phone": re.compile(
            r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,9}"
        ),
        "imei": re.compile(r"\b\d{15}\b"),
        "android_id": re.compile(r"\b[0-9a-fA-F]{16}\b"),
        "gps_coords": re.compile(
            r"-?\d{1,3}\.\d{4,},\s*-?\d{1,3}\.\d{4,}"
        ),
        "credit_card": re.compile(
            r"\b(?:4\d{12}(?:\d{3})?|5[1-5]\d{14}|3[47]\d{13}|6(?:011|5\d{2})\d{12})\b"
        ),
    }

    def __init__(self, sync_db_url: str):
        self.engine = create_engine(sync_db_url, pool_pre_ping=True)
        self.SessionLocal = sessionmaker(bind=self.engine)

    def detect(self, session_id: str) -> int:
        """Scan requests in a session for PII patterns.

        Args:
            session_id: UUID of the analysis session.

        Returns:
            Number of requests tagged with PII.
        """
        sid = uuid.UUID(session_id)
        count = 0

        with self.SessionLocal() as session:
            result = session.execute(
                select(HttpRequest).where(HttpRequest.session_id == sid)
            )
            requests = result.scalars().all()

            for req in requests:
                if self._scan_request(req):
                    # Add PII tag if not already present
                    current_tags = list(req.tags) if req.tags else []
                    if "PII" not in current_tags:
                        current_tags.append("PII")
                        session.execute(
                            update(HttpRequest)
                            .where(HttpRequest.id == req.id)
                            .values(tags=current_tags)
                        )
                        count += 1

            session.commit()

        logger.info("Tagged %d requests with PII in session %s", count, session_id)
        return count

    def _scan_request(self, req: HttpRequest) -> bool:
        """Scan a single request for PII patterns.

        Checks request_body, query string, and serialized request headers.
        """
        texts_to_scan: list[str] = []

        if req.request_body:
            texts_to_scan.append(req.request_body)
        if req.query:
            texts_to_scan.append(req.query)
        if req.request_headers:
            try:
                texts_to_scan.append(json.dumps(req.request_headers))
            except (TypeError, ValueError):
                pass

        combined = " ".join(texts_to_scan)
        if not combined.strip():
            return False

        for pattern_name, pattern in self.PATTERNS.items():
            if pattern.search(combined):
                return True

        return False
