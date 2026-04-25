"""
FastAPI Application for Scrape Service
"""

import os
import uuid
import logging
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

# DB
from src.models import Base, ScrapeJob, ScrapeAsset, User
from src.database import engine, SessionLocal, init_db

# Scraper
from src.scraper import scrape, ScrapeResult

# Auth router
from .auth import router as auth_router, get_current_user

logger = logging.getLogger(__name__)

# Initialize DB (create tables + migrations)
init_db(Base)

app = FastAPI(title="Scrapr API", version="0.1.0")

# CORS (allow credentials with specific origin)
frontend_url = os.getenv("FRONTEND_URL", "https://scrapr.calvinandrean.web.id")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include auth router
app.include_router(auth_router)


class ScrapeRequest(BaseModel):
    url: str = Field(..., description="Target URL to scrape")
    prompt: Optional[str] = Field(None, description="What to extract from the page (leave empty to scrape all data)")
    include_images: bool = True
    include_documents: bool = True
    include_videos: bool = False
    page_depth: int = Field(1, ge=1, le=5, description="Crawl depth (1-5 pages)")
    callback_url: Optional[str] = None  # for async notification


class ScrapeResponse(BaseModel):
    job_id: str
    status: str
    progress: int = 0  # 0-100
    progress_message: Optional[str] = None  # Real-time status message
    result: Optional[dict] = None
    error: Optional[str] = None
    include_images: Optional[bool] = None
    include_documents: Optional[bool] = None
    include_videos: Optional[bool] = None
    page_depth: Optional[int] = None


@app.get("/health")
def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}

@app.get("/api/health")
def api_health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


@app.post("/api/scrape", response_model=ScrapeResponse)
async def create_scrape(
    request: ScrapeRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user)
):
    job_id = str(uuid.uuid4())
    # Persist job as queued, with user ownership
    db: Session = SessionLocal()
    try:
        job = ScrapeJob(
            id=uuid.UUID(job_id),
            url=request.url,
            prompt=request.prompt,
            status="queued",
            created_at=datetime.utcnow(),
            user_id=str(current_user.id),
            page_depth=request.page_depth,
            include_images=request.include_images,
            include_documents=request.include_documents,
            include_videos=request.include_videos,
        )
        db.add(job)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")
    finally:
        db.close()

    background_tasks.add_task(process_job, job_id, request)
    return ScrapeResponse(job_id=job_id, status="queued")


def process_job(job_id: str, req: ScrapeRequest):
    # Mark as processing and reset progress to 0
    db: Session = SessionLocal()
    try:
        job = db.query(ScrapeJob).filter(ScrapeJob.id == uuid.UUID(job_id)).first()
        if job:
            job.status = "processing"
            job.progress = 0
            job.progress_message = "Initializing scraper..."
            db.commit()
    finally:
        db.close()

    # Helper to update progress in DB with message (only increase, never decrease)
    def update_progress(percent: int, message: str = ""):
        db: Session = SessionLocal()
        try:
            job = db.query(ScrapeJob).filter(ScrapeJob.id == uuid.UUID(job_id)).first()
            if job:
                # Only update if new percent is higher than current (prevents backtracking)
                if percent > job.progress:
                    job.progress = percent
                    if message:
                        job.progress_message = message
                    db.commit()
        except Exception as e:
            logger.error(f"Failed to update progress: {e}")
        finally:
            db.close()

    try:
        result: ScrapeResult = scrape(
            url=req.url,
            prompt=req.prompt,
            include_images=req.include_images,
            include_documents=req.include_documents,
            include_videos=req.include_videos,
            page_depth=req.page_depth,
            on_progress=update_progress
        )
        result_dict = result.to_dict()

        # Save result and assets
        db: Session = SessionLocal()
        try:
            job = db.query(ScrapeJob).filter(ScrapeJob.id == uuid.UUID(job_id)).first()
            if job:
                job.status = "completed"
                job.result = result_dict
                job.completed_at = datetime.utcnow()
                job.job_metadata = result_dict.get("metadata")
                db.commit()

                # Save assets to separate table
                assets = result_dict.get("assets", {})
                for img in assets.get("images", []):
                    asset = ScrapeAsset(
                        job_id=job.id,
                        asset_type="image",
                        url=img
                    )
                    db.add(asset)
                for doc in assets.get("documents", []):
                    asset = ScrapeAsset(
                        job_id=job.id,
                        asset_type="document",
                        url=doc
                    )
                    db.add(asset)
                for vid in assets.get("videos", []):
                    asset = ScrapeAsset(
                        job_id=job.id,
                        asset_type="video",
                        url=vid
                    )
                    db.add(asset)
                db.commit()
        finally:
            db.close()

        # Callback if provided
        if req.callback_url:
            import requests
            try:
                requests.post(req.callback_url, json={"job_id": job_id, "status": "completed", "result": result_dict}, timeout=5)
            except:
                pass

    except Exception as e:
        db: Session = SessionLocal()
        try:
            job = db.query(ScrapeJob).filter(ScrapeJob.id == uuid.UUID(job_id)).first()
            if job:
                job.status = "failed"
                job.error = str(e)
                job.completed_at = datetime.utcnow()
                db.commit()
        finally:
            db.close()


@app.get("/api/jobs", response_model=list)
def list_jobs(
    limit: int = 20,
    offset: int = 0,
    current_user: User = Depends(get_current_user)
):
    db: Session = SessionLocal()
    try:
        jobs = db.query(ScrapeJob).filter(
            ScrapeJob.user_id == current_user.id
        ).order_by(ScrapeJob.created_at.desc()).offset(offset).limit(limit).all()
        return [
            {
                "id": str(job.id),
                "url": job.url,
                "prompt": job.prompt,
                "status": job.status,
                "progress": job.progress or 0,
                "progress_message": job.progress_message or "",
                "created_at": job.created_at.isoformat() if job.created_at else None,
                "completed_at": job.completed_at.isoformat() if job.completed_at else None,
                "error": job.error,
                "include_images": job.include_images,
                "include_documents": job.include_documents,
                "include_videos": job.include_videos,
                "page_depth": job.page_depth,
            }
            for job in jobs
        ]
    finally:
        db.close()


@app.get("/api/scrape/{job_id}", response_model=ScrapeResponse)
def get_scrape(job_id: str, current_user: User = Depends(get_current_user)):
    db: Session = SessionLocal()
    try:
        job = db.query(ScrapeJob).filter(
            ScrapeJob.id == uuid.UUID(job_id),
            ScrapeJob.user_id == current_user.id
        ).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        return ScrapeResponse(
            job_id=str(job.id),
            status=job.status,
            progress=job.progress or 0,
            progress_message=job.progress_message or "",
            result=job.result,
            error=job.error,
            include_images=job.include_images,
            include_documents=job.include_documents,
            include_videos=job.include_videos,
            page_depth=job.page_depth,
        )
    finally:
        db.close()


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)