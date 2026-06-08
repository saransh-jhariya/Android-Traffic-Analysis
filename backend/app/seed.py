"""
Seed script — creates default admin user.

Usage: python -m app.seed
"""

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session as DbSession

from app.config import settings
from app.database import Base
from app.models.user import User
from app.utils.auth import get_password_hash


def seed():
    """Create the default admin user if it doesn't already exist."""
    engine = create_engine(
        settings.SYNC_DATABASE_URL,
        echo=False,
    )

    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    with DbSession(engine) as session:
        existing = session.execute(
            select(User).where(User.username == "admin")
        ).scalar_one_or_none()

        if existing:
            print("Admin user already exists.")
            return

        admin = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
        )
        session.add(admin)
        session.commit()
        print("Default admin user created (username: admin, password: admin123)")


if __name__ == "__main__":
    seed()
