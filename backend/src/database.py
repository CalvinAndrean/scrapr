"""
Database connection and session management.
"""

import os
from urllib.parse import urlparse, parse_qs
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

def _get_schema():
    db_url = os.getenv("DATABASE_URL", "")
    if db_url:
        parsed = urlparse(db_url)
        qs = parse_qs(parsed.query)
        return qs.get("schema", [None])[0]
    return None

_schema = _get_schema()

raw_db_url = os.getenv("DATABASE_URL", "sqlite:///scrape.db")
parsed = urlparse(raw_db_url)
query_params = parse_qs(parsed.query)
schema = query_params.get("schema", [None])[0]
# Build clean DB URL without query parameters
clean_parsed = parsed._replace(query="")
clean_db_url = clean_parsed.geturl()

engine = create_engine(clean_db_url, echo=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db(Base):
    """Create tables and apply migrations."""
    # Apply schema globally if provided
    if _schema:
        Base.metadata.schema = _schema
    Base.metadata.create_all(bind=engine)
    # Add progress column if missing
    with engine.begin() as conn:
        try:
            table = f"{_schema}.scrape_jobs" if _schema else "scrape_jobs"
            conn.execute(text(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS progress INTEGER NOT NULL DEFAULT 0"))
        except Exception as e:
            print(f"Failed to add progress column: {e}")
        try:
            # Add user_id column for ownership (nullable for backward compatibility)
            conn.execute(text(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS user_id VARCHAR(100)"))
        except Exception as e:
            print(f"Failed to add user_id column: {e}")
        # Migrate user_id from VARCHAR(100) to UUID if needed
        try:
            # Check current column type and alter if it's not already UUID
            # This converts existing string UUIDs to proper UUID type
            conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN user_id TYPE UUID USING user_id::uuid"))
        except Exception as e:
            # Ignore errors: column doesn't exist, already UUID, or no rows to convert
            print(f"Migration note (user_id type): {e}")
