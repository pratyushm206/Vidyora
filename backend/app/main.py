import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(override=False)

from app.api import ingest, ask, quiz, health, progress, planner, summaries, conversations
from app.api import study_visuals
from app.db.session import Base, engine
from app.db import models as _models
from app.db.models import User
from app.db.session import SessionLocal
from sqlalchemy import inspect

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create missing local tables; use managed migrations for production schemas."""
    Base.metadata.create_all(bind=engine)
    # Additive migration for databases created before Auth and Storage integration.
    with engine.begin() as connection:
        columns = {column["name"] for column in inspect(engine).get_columns("documents")}
        if "file_size_bytes" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE documents ADD COLUMN file_size_bytes BIGINT NOT NULL DEFAULT 0"
            )
        if "storage_path" not in columns:
            connection.exec_driver_sql("ALTER TABLE documents ADD COLUMN storage_path VARCHAR")
        if "content" not in columns:
            connection.exec_driver_sql("ALTER TABLE documents ADD COLUMN content TEXT")
        user_columns = {column["name"] for column in inspect(engine).get_columns("users")}
        if "auth_user_id" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN auth_user_id UUID")
        if "grade" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN grade VARCHAR")
        if "academic_detail" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN academic_detail VARCHAR")
        if "subjects" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN subjects JSON NOT NULL DEFAULT '[]'")
        # Link RAG chunks to a specific library item so deleting/editing one note
        # never affects another note that happens to share the same display name.
        if engine.dialect.name == "postgresql" and inspect(engine).has_table("document_chunks", schema="public"):
            # Avoid reflecting the pgvector column through SQLAlchemy's generic
            # type mapper; PostgreSQL can safely apply this additive migration.
            connection.exec_driver_sql(
                "ALTER TABLE public.document_chunks ADD COLUMN IF NOT EXISTS document_id UUID"
            )
            connection.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id "
                "ON public.document_chunks(document_id)"
            )
        elif engine.dialect.name == "sqlite" and inspect(engine).has_table("document_chunks"):
            chunk_columns = {
                row["name"] for row in connection.exec_driver_sql("PRAGMA table_info(document_chunks)").mappings()
            }
            if "document_id" not in chunk_columns:
                connection.exec_driver_sql("ALTER TABLE document_chunks ADD COLUMN document_id UUID")
            connection.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks(document_id)"
            )
    if os.getenv("DEMO_MODE") == "1":
        db = SessionLocal()
        try:
            email = os.getenv("DEMO_USER_EMAIL", "rohan@genai.tutor")
            if not db.query(User).filter(User.email == email).first():
                db.add(User(email=email, name="Demo Learner"))
                db.commit()
        finally:
            db.close()
    yield


app = FastAPI(title="Vidyora API", lifespan=lifespan)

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
app.include_router(conversations.router)
app.include_router(study_visuals.router)
app.include_router(health.router, tags=["Health"])

@app.get("/")
async def root():
    logger.info("Root endpoint accessed")
    return {"message": "Welcome to Vidyora API"}
