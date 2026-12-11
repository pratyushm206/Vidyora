import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(override=False)

from app.api import ingest, ask, quiz, health, progress, planner, summaries
from app.db.session import Base, engine
from app.db import models as _models

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="Vidyora API")


@app.on_event("startup")
async def initialize_database():
    """Create missing local tables; use managed migrations for production schemas."""
    Base.metadata.create_all(bind=engine)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(ingest.router, tags=["Ingest"])
app.include_router(ask.router, tags=["Ask"])
app.include_router(quiz.router, tags=["Quiz"])
app.include_router(progress.router, tags=["Progress"])
app.include_router(planner.router, tags=["Planner"])
app.include_router(summaries.router, tags=["Summaries"])
app.include_router(health.router, tags=["Health"])

@app.get("/")
async def root():
    logger.info("Root endpoint accessed")
    return {"message": "Welcome to Vidyora API"}
