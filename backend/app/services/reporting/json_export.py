"""
JSON report generator.
"""

import json
import logging
import os
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


class JSONReportGenerator:
    """Generates structured JSON analysis reports."""

    def generate(self, report_data: dict, output_path: str) -> None:
        """Generate a JSON report.

        Args:
            report_data: Dictionary containing session, findings, requests, stats.
            output_path: File path to write the report to.
        """
        output = {
            "meta": {
                "title": report_data.get("title", "Analysis Report"),
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "generator": "TraffIQ",
                "version": "1.0.0",
            },
            "session": report_data.get("session"),
            "stats": report_data.get("stats", {}),
            "findings": report_data.get("findings", []),
        }

        if report_data.get("include_requests", True):
            output["requests"] = report_data.get("requests", [])

        # Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2, default=str, ensure_ascii=False)

        logger.info("JSON report generated: %s", output_path)
