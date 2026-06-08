"""
TraffIQ API — Android App Network Traffic Intelligence Platform.

FastAPI application entry point.
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth, sessions, requests, findings, reports

app = FastAPI(
    title="TraffIQ API",
    description="Android App Network Traffic Intelligence & Privacy Analysis Platform",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(requests.router)
app.include_router(findings.router)
app.include_router(reports.router)


@app.on_event("startup")
async def startup_event():
    """Create required directories on startup."""
    os.makedirs("reports", exist_ok=True)


@app.get("/api/v1/health", tags=["health"])
async def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "traffiq"}
