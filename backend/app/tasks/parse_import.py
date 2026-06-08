"""
Celery task for parsing Burp Suite XML imports.

Orchestrates XML parsing, tracker detection, and PII scanning.
"""

import logging
import os

from app.config import settings
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="app.tasks.parse_burp_xml", bind=True)
def parse_burp_xml(self, file_path: str, session_id: str) -> dict:
    """Parse a Burp XML file and run detection pipelines.

    Args:
        file_path: Path to the uploaded XML file.
        session_id: UUID of the target analysis session.

    Returns:
        Summary dict with counts.
    """
    from app.services.parser.burp_xml import BurpXMLParser
    from app.services.detection.tracker import TrackerDetector
    from app.services.detection.pii import PIIDetector

    sync_url = settings.SYNC_DATABASE_URL

    # Step 1: Parse XML
    logger.info("Parsing Burp XML: %s for session %s", file_path, session_id)
    parser = BurpXMLParser(sync_url)
    request_count = parser.parse(file_path, session_id)
    logger.info("Parsed %d requests", request_count)

    # Step 2: Detect trackers
    logger.info("Running tracker detection for session %s", session_id)
    tracker_detector = TrackerDetector(sync_url)
    tracker_count = tracker_detector.detect(session_id)
    logger.info("Detected %d trackers", tracker_count)

    # Step 3: Detect PII
    logger.info("Running PII detection for session %s", session_id)
    pii_detector = PIIDetector(sync_url)
    pii_count = pii_detector.detect(session_id)
    logger.info("Tagged %d requests with PII", pii_count)

    # Clean up temp file
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
    except OSError:
        logger.warning("Could not remove temp file: %s", file_path)

    return {
        "session_id": session_id,
        "requests_parsed": request_count,
        "trackers_detected": tracker_count,
        "pii_tagged": pii_count,
    }
