"""
Tracker domain detector.

Loads known tracker domains from a JSON file and flags matching requests
in the database.
"""

import json
import logging
import os
import uuid

from sqlalchemy import create_engine, select, update
from sqlalchemy.orm import Session as DbSession, sessionmaker

from app.models.request import HttpRequest

logger = logging.getLogger(__name__)

# Path to tracker domains data file
TRACKER_DOMAINS_PATH = os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "data", "trackers", "tracker_domains.json"
)


class TrackerDetector:
    """Detects tracker domains in captured HTTP requests."""

    def __init__(self, sync_db_url: str):
        self.engine = create_engine(sync_db_url, pool_pre_ping=True)
        self.SessionLocal = sessionmaker(bind=self.engine)
        self.tracker_map: dict[str, dict] = {}
        self._load_trackers()

    def _load_trackers(self) -> None:
        """Load tracker domains from JSON file."""
        resolved = os.path.normpath(TRACKER_DOMAINS_PATH)
        try:
            with open(resolved, "r", encoding="utf-8") as f:
                trackers = json.load(f)
            for entry in trackers:
                domain = entry["domain"].lower()
                self.tracker_map[domain] = {
                    "name": entry.get("name", domain),
                    "category": entry.get("category", "unknown"),
                }
            logger.info("Loaded %d tracker domains", len(self.tracker_map))
        except FileNotFoundError:
            logger.warning("Tracker domains file not found at %s", resolved)
        except Exception as exc:
            logger.error("Failed to load tracker domains: %s", exc)

    def _match_tracker(self, host: str) -> dict | None:
        """Check if a host matches any known tracker domain (suffix match)."""
        host_lower = host.lower()
        for domain, info in self.tracker_map.items():
            if host_lower == domain or host_lower.endswith("." + domain):
                return info
        return None

    def detect(self, session_id: str) -> int:
        """Detect trackers in all requests for a session.

        Args:
            session_id: UUID of the analysis session.

        Returns:
            Number of requests flagged as trackers.
        """
        sid = uuid.UUID(session_id)
        count = 0

        with self.SessionLocal() as session:
            result = session.execute(
                select(HttpRequest.id, HttpRequest.host).where(
                    HttpRequest.session_id == sid,
                    HttpRequest.is_tracker.is_(False),
                )
            )
            rows = result.all()

            updates: list[dict] = []
            for row in rows:
                match = self._match_tracker(row.host)
                if match:
                    updates.append({
                        "id": row.id,
                        "is_tracker": True,
                        "tracker_name": match["name"],
                        "tracker_category": match["category"],
                    })
                    count += 1

            # Batch update
            for batch_start in range(0, len(updates), 500):
                batch = updates[batch_start : batch_start + 500]
                for upd in batch:
                    session.execute(
                        update(HttpRequest)
                        .where(HttpRequest.id == upd["id"])
                        .values(
                            is_tracker=upd["is_tracker"],
                            tracker_name=upd["tracker_name"],
                            tracker_category=upd["tracker_category"],
                        )
                    )
                session.commit()

        logger.info("Detected %d trackers in session %s", count, session_id)
        return count
