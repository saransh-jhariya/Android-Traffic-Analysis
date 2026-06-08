"""
Reusable pagination utilities for list endpoints.
"""

import math

from fastapi import Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import Select


class PaginationParams:
    """FastAPI dependency for pagination query parameters."""

    def __init__(
        self,
        page: int = Query(1, ge=1, description="Page number"),
        page_size: int = Query(50, ge=1, le=200, description="Items per page"),
    ):
        self.page = page
        self.page_size = page_size

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


async def paginate(
    query: Select,
    db: AsyncSession,
    params: PaginationParams,
) -> dict:
    """Execute a paginated query and return results with metadata.

    Args:
        query: Base SQLAlchemy select query.
        db: Async database session.
        params: Pagination parameters.

    Returns:
        Dict with items, total, page, page_size, and total_pages.
    """
    # Count total rows
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    paginated_query = query.offset(params.offset).limit(params.page_size)
    result = await db.execute(paginated_query)
    items = result.scalars().all()

    total_pages = math.ceil(total / params.page_size) if params.page_size > 0 else 0

    return {
        "items": items,
        "total": total,
        "page": params.page,
        "page_size": params.page_size,
        "total_pages": total_pages,
    }
