"""
Burp Suite XML parser.

Parses Burp Suite XML exports using iterative lxml parsing for memory
efficiency and batch-inserts HTTP request/response records into the database.
"""

import base64
import logging
import uuid
from urllib.parse import urlparse

from lxml import etree
from sqlalchemy import create_engine
from sqlalchemy.orm import Session as DbSession, sessionmaker

from app.models.request import HttpRequest

logger = logging.getLogger(__name__)


class BurpXMLParser:
    """Parses Burp Suite XML exports and stores captured HTTP traffic."""

    BATCH_SIZE = 500

    def __init__(self, sync_db_url: str):
        self.engine = create_engine(sync_db_url, pool_pre_ping=True)
        self.SessionLocal = sessionmaker(bind=self.engine)

    def parse(self, file_path: str, session_id: str) -> int:
        """Parse a Burp XML file and insert requests into the database.

        Args:
            file_path: Path to the Burp Suite XML file.
            session_id: UUID of the analysis session.

        Returns:
            Total number of requests inserted.
        """
        total = 0
        batch: list[dict] = []
        sid = uuid.UUID(session_id)

        context = etree.iterparse(file_path, events=("end",), tag="item")

        for _, elem in context:
            try:
                record = self._parse_item(elem, sid)
                if record:
                    batch.append(record)
                    total += 1

                if len(batch) >= self.BATCH_SIZE:
                    self._flush_batch(batch)
                    batch = []
            except Exception as exc:
                logger.warning("Failed to parse item: %s", exc)
            finally:
                # Free memory
                elem.clear()
                parent = elem.getparent()
                if parent is not None:
                    parent.remove(elem)

        # Flush remaining records
        if batch:
            self._flush_batch(batch)

        logger.info("Parsed %d requests from %s", total, file_path)
        return total

    def _parse_item(self, elem: etree._Element, session_id: uuid.UUID) -> dict | None:
        """Parse a single <item> element into a request dict."""
        url_text = self._get_text(elem, "url")
        if not url_text:
            return None

        parsed_url = urlparse(url_text)
        method = self._get_text(elem, "method") or "GET"
        host = self._get_text(elem, "host") or parsed_url.hostname or ""
        path = parsed_url.path or "/"
        query = parsed_url.query or None
        scheme = self._get_text(elem, "protocol") or parsed_url.scheme or "https"
        status_code_text = self._get_text(elem, "status")
        status_code = int(status_code_text) if status_code_text and status_code_text.isdigit() else None
        content_type = self._get_text(elem, "mimetype")
        is_tls = scheme.lower() == "https"

        # Parse request data
        request_headers, request_body = self._parse_message(elem, "request")
        response_headers, response_body = self._parse_message(elem, "response")

        return {
            "id": uuid.uuid4(),
            "session_id": session_id,
            "method": method.upper(),
            "scheme": scheme,
            "host": host,
            "path": path,
            "query": query,
            "request_headers": request_headers,
            "request_body": request_body,
            "status_code": status_code,
            "response_headers": response_headers,
            "response_body": response_body,
            "content_type": content_type,
            "is_tls": is_tls,
            "tags": [],
            "is_tracker": False,
        }

    def _parse_message(
        self, elem: etree._Element, tag: str
    ) -> tuple[dict | None, str | None]:
        """Parse a <request> or <response> element, handling base64 encoding."""
        msg_elem = elem.find(tag)
        if msg_elem is None or not msg_elem.text:
            return None, None

        raw = msg_elem.text
        is_base64 = msg_elem.get("base64", "false").lower() == "true"

        try:
            if is_base64:
                decoded = base64.b64decode(raw)
            else:
                decoded = raw.encode("utf-8", errors="replace")
        except Exception:
            return None, None

        # Split headers and body on \r\n\r\n
        text = decoded.decode("utf-8", errors="replace")
        parts = text.split("\r\n\r\n", 1)
        header_block = parts[0]
        body = parts[1] if len(parts) > 1 else None

        # Parse headers into dict
        headers: dict[str, str] = {}
        lines = header_block.split("\r\n")
        for line in lines[1:]:  # Skip the first line (request line / status line)
            if ": " in line:
                key, value = line.split(": ", 1)
                headers[key] = value

        return headers if headers else None, body

    @staticmethod
    def _get_text(elem: etree._Element, tag: str) -> str | None:
        """Safely get text content of a child element."""
        child = elem.find(tag)
        if child is not None and child.text:
            return child.text.strip()
        return None

    def _flush_batch(self, batch: list[dict]) -> None:
        """Bulk insert a batch of request records."""
        with self.SessionLocal() as session:
            session.bulk_insert_mappings(HttpRequest, batch)
            session.commit()
            logger.debug("Flushed batch of %d records", len(batch))
