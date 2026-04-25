"""
Database models for Scrape service
Using async SQL with SQLAlchemy 2.0
"""

import os
from urllib.parse import urlparse, parse_qs
from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Boolean, DateTime, JSON, Text, Integer, create_engine, MetaData
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.sql import func
import uuid

# Determine schema from DATABASE_URL at import time
def _get_schema():
    db_url = os.getenv("DATABASE_URL", "")
    if db_url:
        parsed = urlparse(db_url)
        qs = parse_qs(parsed.query)
        return qs.get("schema", [None])[0]
    return None

_schema = _get_schema()

# Base class with schema set
class Base(DeclarativeBase):
    metadata = MetaData(schema=_schema)

# Job model
class ScrapeJob(Base):
    __tablename__ = "scrape_jobs"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID, primary_key=True, default=uuid.uuid4)
    url: Mapped[str] = mapped_column(String, nullable=False)
    prompt: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # nullable for scrape all
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="queued")
    result: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # entire ScrapeResult as JSON
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID, nullable=True)
    job_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 0-100
    progress_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # Real-time status message
    page_depth: Mapped[int] = mapped_column(Integer, nullable=False, default=1)  # crawl depth
    include_images: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    include_documents: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    include_videos: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # assets relationship not needed for now; we store asset URLs inside result JSON

# Asset model (optional)
class ScrapeAsset(Base):
    __tablename__ = "scrape_assets"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID, primary_key=True, default=uuid.uuid4)
    job_id: Mapped[uuid.UUID] = mapped_column(PGUUID, nullable=False)  # no FK for speed, enforce in app if needed
    asset_type: Mapped[str] = mapped_column(String(20), nullable=False)  # image, document, video
    url: Mapped[str] = mapped_column(String, nullable=False)
    local_path: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# User model for authentication
class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    hashed_password: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    google_id: Mapped[Optional[str]] = mapped_column(String(255), unique=True, nullable=True)
    name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
