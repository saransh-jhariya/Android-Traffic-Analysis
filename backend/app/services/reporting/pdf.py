"""
PDF report generator using Jinja2 templates and WeasyPrint.
"""

import logging
import os
from datetime import datetime, timezone

from jinja2 import Template
from weasyprint import HTML

logger = logging.getLogger(__name__)

# Professional HTML template with dark theme and cyan accents
HTML_TEMPLATE = """
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
    @page { margin: 1.5cm; size: A4; }
    * { box-sizing: border-box; }
    body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        background-color: #1a1a2e;
        color: #e0e0e0;
        margin: 0;
        padding: 20px;
        font-size: 11px;
        line-height: 1.5;
    }

    /* Title Page */
    .title-page {
        text-align: center;
        padding: 120px 0 60px 0;
        page-break-after: always;
    }
    .title-page h1 {
        color: #00d4ff;
        font-size: 36px;
        margin-bottom: 10px;
        letter-spacing: 2px;
    }
    .title-page .subtitle {
        color: #a0a0a0;
        font-size: 16px;
        margin-bottom: 40px;
    }
    .title-page .meta {
        color: #888;
        font-size: 12px;
    }

    h2 {
        color: #00d4ff;
        border-bottom: 2px solid #00d4ff;
        padding-bottom: 6px;
        margin-top: 30px;
    }
    h3 { color: #00b8d4; margin-top: 20px; }

    /* Tables */
    table {
        width: 100%;
        border-collapse: collapse;
        margin: 15px 0;
    }
    th {
        background-color: #16213e;
        color: #00d4ff;
        padding: 8px 10px;
        text-align: left;
        font-weight: 600;
    }
    td {
        padding: 6px 10px;
        border-bottom: 1px solid #2a2a4a;
    }
    tr:nth-child(even) { background-color: #1a1a3e; }

    /* Severity badges */
    .severity-critical { color: #ff4444; font-weight: bold; }
    .severity-high { color: #ff8c00; font-weight: bold; }
    .severity-medium { color: #ffd700; font-weight: bold; }
    .severity-low { color: #00d4ff; font-weight: bold; }
    .severity-info { color: #a0a0a0; }

    /* Code blocks */
    pre {
        background-color: #0a0a1a;
        border: 1px solid #2a2a4a;
        border-radius: 4px;
        padding: 10px;
        overflow-x: auto;
        font-size: 10px;
        white-space: pre-wrap;
        word-wrap: break-word;
    }

    .summary-box {
        background-color: #16213e;
        border-left: 4px solid #00d4ff;
        padding: 15px;
        margin: 15px 0;
        border-radius: 0 4px 4px 0;
    }
    .stat { display: inline-block; margin-right: 30px; }
    .stat-value { font-size: 24px; color: #00d4ff; font-weight: bold; }
    .stat-label { color: #888; font-size: 10px; text-transform: uppercase; }

    .page-break { page-break-before: always; }
</style>
</head>
<body>

<!-- Title Page -->
<div class="title-page">
    <h1>TraffIQ</h1>
    <div class="subtitle">Network Traffic Analysis Report</div>
    <hr style="border-color: #00d4ff; width: 200px;">
    <h2 style="border: none; text-align: center;">{{ title }}</h2>
    <div class="meta">
        <p>Generated: {{ generated_at }}</p>
        {% if session %}
        <p>Application: {{ session.app_name or 'N/A' }} {{ session.app_version or '' }}</p>
        <p>Session: {{ session.name }}</p>
        {% endif %}
    </div>
</div>

<!-- Executive Summary -->
<h2>Executive Summary</h2>
<div class="summary-box">
    <div class="stat">
        <div class="stat-value">{{ stats.total_findings }}</div>
        <div class="stat-label">Total Findings</div>
    </div>
    <div class="stat">
        <div class="stat-value">{{ stats.total_requests }}</div>
        <div class="stat-label">Requests Analyzed</div>
    </div>
    <div class="stat">
        <div class="stat-value">{{ stats.tracker_count }}</div>
        <div class="stat-label">Trackers Detected</div>
    </div>
    <div class="stat">
        <div class="stat-value">{{ stats.tracker_percentage }}%</div>
        <div class="stat-label">Tracker Ratio</div>
    </div>
</div>

<!-- Session Overview -->
{% if session %}
<h2>Session Overview</h2>
<table>
    <tr><th>Property</th><th>Value</th></tr>
    <tr><td>Session Name</td><td>{{ session.name }}</td></tr>
    <tr><td>Application</td><td>{{ session.app_name or 'N/A' }}</td></tr>
    <tr><td>Version</td><td>{{ session.app_version or 'N/A' }}</td></tr>
    <tr><td>APK Hash</td><td>{{ session.apk_hash or 'N/A' }}</td></tr>
    <tr><td>Android Version</td><td>{{ session.android_ver or 'N/A' }}</td></tr>
    <tr><td>Status</td><td>{{ session.status }}</td></tr>
</table>
{% endif %}

<!-- Findings -->
{% if findings %}
<div class="page-break"></div>
<h2>Findings</h2>
{% for finding in findings %}
<h3>{{ loop.index }}. {{ finding.title }}</h3>
<table>
    <tr>
        <td><strong>Severity</strong></td>
        <td><span class="severity-{{ finding.severity | lower }}">{{ finding.severity | upper }}</span></td>
    </tr>
    <tr>
        <td><strong>Status</strong></td>
        <td>{{ finding.status }}</td>
    </tr>
    {% if finding.description %}
    <tr>
        <td><strong>Description</strong></td>
        <td>{{ finding.description }}</td>
    </tr>
    {% endif %}
</table>

{% if finding.requests and include_requests %}
<h4>Related Requests</h4>
<table>
    <tr><th>Method</th><th>Host</th><th>Path</th><th>Status</th></tr>
    {% for req in finding.requests %}
    <tr>
        <td>{{ req.method }}</td>
        <td>{{ req.host }}</td>
        <td>{{ req.path or '/' }}</td>
        <td>{{ req.status_code or 'N/A' }}</td>
    </tr>
    {% endfor %}
</table>
{% endif %}
{% endfor %}
{% endif %}

<!-- Request Evidence -->
{% if include_requests and requests %}
<div class="page-break"></div>
<h2>Request Evidence</h2>
<table>
    <tr><th>#</th><th>Method</th><th>Host</th><th>Path</th><th>Status</th><th>Tracker</th></tr>
    {% for req in requests[:100] %}
    <tr>
        <td>{{ loop.index }}</td>
        <td>{{ req.method }}</td>
        <td>{{ req.host }}</td>
        <td>{{ (req.path or '/')[:60] }}</td>
        <td>{{ req.status_code or 'N/A' }}</td>
        <td>{{ '✓' if req.is_tracker else '' }}</td>
    </tr>
    {% endfor %}
</table>
{% if requests | length > 100 %}
<p><em>... and {{ requests | length - 100 }} more requests</em></p>
{% endif %}
{% endif %}

<!-- Appendix -->
<div class="page-break"></div>
<h2>Appendix</h2>
<p>This report was automatically generated by TraffIQ — Android App Network Traffic Intelligence Platform.</p>
<p>Report generated at: {{ generated_at }}</p>

</body>
</html>
"""


class PDFReportGenerator:
    """Generates PDF reports from analysis data."""

    def generate(self, report_data: dict, output_path: str) -> None:
        """Generate a PDF report.

        Args:
            report_data: Dictionary containing session, findings, requests, stats.
            output_path: File path to write the PDF to.
        """
        template = Template(HTML_TEMPLATE)

        context = {
            "title": report_data.get("title", "Analysis Report"),
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "session": report_data.get("session"),
            "findings": report_data.get("findings", []),
            "requests": report_data.get("requests", []),
            "stats": report_data.get("stats", {
                "total_findings": 0,
                "total_requests": 0,
                "tracker_count": 0,
                "tracker_percentage": 0.0,
            }),
            "include_requests": report_data.get("include_requests", True),
        }

        html_content = template.render(**context)

        # Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        HTML(string=html_content).write_pdf(output_path)
        logger.info("PDF report generated: %s", output_path)
