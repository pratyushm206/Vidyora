"""Supabase Postgres vector search for per-user study notes."""

import logging
import threading
import uuid
import unicodedata

from sentence_transformers import SentenceTransformer
from sqlalchemy import text

from app.db.session import engine

logger = logging.getLogger(__name__)
EMBEDDING_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
_embedding_model = None
_embedding_lock = threading.Lock()


def _get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        with _embedding_lock:
            if _embedding_model is None:
                try:
                    _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
                except Exception as exc:
                    logger.exception("Could not load the study embedding model")
                    raise RuntimeError("The study embedding model could not be loaded.") from exc
    return _embedding_model


def _chunk_text(text_value: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    words = text_value.split()
    step = chunk_size - overlap
    return [" ".join(words[index:index + chunk_size]) for index in range(0, len(words), step)]


def sanitize_text(value: str) -> str:
    """Strip NUL and non-printing control characters before text hits Postgres/embeddings."""
    return "".join(
        " " if character == "\x00" else character
        for character in str(value)
        if character == "\x00" or character in "\n\r\t" or unicodedata.category(character) != "Cc"
    )


def _vector_literal(values) -> str:
    return "[" + ",".join(f"{float(value):.8f}" for value in values) + "]"


def add_document(text_value: str, source: str, user_id: str = "global", document_id: str | None = None) -> int:
    text_value = sanitize_text(text_value)
    source = sanitize_text(source).strip()
    chunks = _chunk_text(text_value)
    if not chunks:
        return 0
    model = _get_embedding_model()
    embeddings = model.encode(chunks, normalize_embeddings=True, show_progress_bar=False)
    rows = [
        {
            "id": str(uuid.uuid4()),
            "document_id": document_id,
            "user_id": user_id,
            "source": source,
            "content": chunk,
            "embedding": _vector_literal(embedding),
        }
        for chunk, embedding in zip(chunks, embeddings)
    ]
    with engine.begin() as connection:
        connection.exec_driver_sql("SET LOCAL search_path TO public, extensions")
        connection.execute(
            text("""
                INSERT INTO public.document_chunks (id, document_id, user_id, source, content, embedding)
                VALUES (:id, :document_id, :user_id, :source, :content, CAST(:embedding AS extensions.vector(384)))
            """),
            rows,
        )
    return len(chunks)


def query_documents(query: str, n_results: int = 4, user_id: str | None = None) -> list[dict]:
    if not user_id:
        return []
    embedding = _get_embedding_model().encode([query], normalize_embeddings=True, show_progress_bar=False)[0]
    limit = max(1, min(int(n_results), 20))
    with engine.begin() as connection:
        connection.exec_driver_sql("SET LOCAL search_path TO public, extensions")
        results = connection.execute(
            text("""
                SELECT content, source,
                       embedding <=> CAST(:query_embedding AS extensions.vector(384)) AS distance
                FROM public.document_chunks
                WHERE user_id = CAST(:user_id AS uuid)
                ORDER BY embedding <=> CAST(:query_embedding AS extensions.vector(384))
                LIMIT :limit
            """),
            {"query_embedding": _vector_literal(embedding), "user_id": user_id, "limit": limit},
        ).mappings().all()
    return [
        {"text": row["content"], "source": row["source"], "score": float(row["distance"])}
        for row in results
    ]


def delete_document_chunks(source: str, user_id: str = "global", document_id: str | None = None) -> bool:
    with engine.begin() as connection:
        if document_id:
            result = connection.execute(
                text("DELETE FROM public.document_chunks WHERE document_id = CAST(:document_id AS uuid) AND user_id = CAST(:user_id AS uuid)"),
                {"document_id": document_id, "user_id": user_id},
            )
            connection.execute(
                text("DELETE FROM public.document_chunks WHERE document_id IS NULL AND source = :source AND user_id = CAST(:user_id AS uuid)"),
                {"source": source, "user_id": user_id},
            )
        else:
            result = connection.execute(
                text("DELETE FROM public.document_chunks WHERE source = :source AND user_id = CAST(:user_id AS uuid)"),
                {"source": source, "user_id": user_id},
            )
    return result.rowcount >= 0


def get_document_chunk_text(source: str, user_id: str, document_id: str | None = None) -> str:
    """Recover legacy text notes that predate storing their original text on documents."""
    with engine.begin() as connection:
        if document_id:
            query = text("""
                SELECT content FROM public.document_chunks
                WHERE document_id = CAST(:document_id AS uuid) AND user_id = CAST(:user_id AS uuid)
                ORDER BY created_at, id
            """)
            parameters = {"document_id": document_id, "user_id": user_id}
        else:
            query = text("""
                SELECT content FROM public.document_chunks
                WHERE source = :source AND user_id = CAST(:user_id AS uuid)
                ORDER BY created_at, id
            """)
            parameters = {"source": source, "user_id": user_id}
        rows = connection.execute(query, parameters).scalars().all()
        if not rows and document_id:
            rows = connection.execute(
                text("""
                    SELECT content FROM public.document_chunks
                    WHERE document_id IS NULL AND source = :source AND user_id = CAST(:user_id AS uuid)
                    ORDER BY created_at, id
                """),
                {"source": source, "user_id": user_id},
            ).scalars().all()
    if not rows:
        return ""
    words = []
    for index, chunk in enumerate(rows):
        chunk_words = chunk.split()
        words.extend(chunk_words if index == 0 else chunk_words[50:])
    return " ".join(words)
