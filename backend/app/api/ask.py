"""Bounded, user-scoped study question endpoint."""
import asyncio
import logging
from typing import Literal, Optional

from fastapi import APIRouter, Depends
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.core.gemini import (
    GEMINI_ENABLED, GEMINI_API_KEY, GeminiAPIError, GeminiEmptyResponse,
    GeminiTransportError, generate_answer,
)
from app.core.knowledge_base import query_documents
from app.core.supabase_client import get_user_documents
from app.core.supabase_auth import require_supabase_user

router = APIRouter()
logger = logging.getLogger(__name__)
SEARCH_TIMEOUT_SECONDS = 45
ANSWER_TIMEOUT_SECONDS = 35


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


def local_study_answer(question: str, docs: list[dict]) -> str:
    """Small offline fallback so Study remains useful without a Gemini key."""
    normalized = question.strip().lower().strip(".!? ")
    if normalized in {"hi", "hello", "hey", "good morning", "good afternoon", "good evening"}:
        return "Hi! Ask me a question about your uploaded study notes, and I’ll help you review them."
    if not docs:
        return ("I can help explain your study materials when they’re uploaded. "
                "Add a text based PDF or paste your notes on the Ingest page, then ask again. "
                "AI explanations are unavailable until Gemini is configured.")

    excerpts = []
    for doc in docs[:3]:
        text = " ".join(str(doc.get("text", "")).split())
        if text:
            excerpts.append(f"From {doc.get('source', 'your notes')}: {text[:900]}")
    if not excerpts:
        return "I found your study materials, but couldn’t extract useful text from them. Try a text based PDF or paste your notes."
    return ("Gemini is unavailable, so here is the closest information I found in your notes. "
            "Check the original material for context:\n\n" + "\n\n".join(excerpts))


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    username: Optional[str] = None
    top_k: int = Field(default=4, ge=1, le=8)
    level: Optional[str] = Field(default="intermediate", max_length=40)
    history: list[ChatMessage] = Field(default_factory=list, max_length=10)


class Source(BaseModel):
    source: str
    text: str
    score: float


class AskResponse(BaseModel):
    answer: str
    sources: list[Source]
    used_model: str
    error_code: Optional[str] = None


@router.post("/ask", response_model=AskResponse)
async def ask(request: AskRequest, current_user: dict = Depends(require_supabase_user)):
    normalized_question = request.question.strip().lower().strip(".!? ")
    if normalized_question in {"hi", "hii", "hiii", "hello", "hey", "heyy",
                               "good morning", "good afternoon", "good evening"}:
        return {"answer": local_study_answer(request.question, []), "sources": [],
                "used_model": "local", "error_code": None}

    user = current_user
    user_id = current_user["id"]
    docs = []
    notes_status = "not_uploaded"
    if user:
        try:
            learner_documents = await run_in_threadpool(get_user_documents, current_user["id"])
        except Exception:
            logger.exception("Could not read the learner's document list")
            learner_documents = []
            notes_status = "retrieval_failed"
        if learner_documents:
            notes_status = "no_match"
            try:
                docs = await asyncio.wait_for(
                    run_in_threadpool(query_documents, request.question, request.top_k, user_id),
                    timeout=SEARCH_TIMEOUT_SECONDS,
                )
                if docs:
                    notes_status = "available"
            except asyncio.TimeoutError:
                notes_status = "retrieval_failed"
                logger.warning("Study note retrieval exceeded %ss", SEARCH_TIMEOUT_SECONDS)
            except Exception:
                notes_status = "retrieval_failed"
                logger.exception("Study note retrieval failed; answering without note context")

    context = "\n\n".join(f"[{doc['source']}] {doc['text']}" for doc in docs)
    if not GEMINI_ENABLED or not GEMINI_API_KEY:
        return {"answer": "Gemini is disabled or its API key is missing from backend/.env. Restart the backend after updating that configuration.",
                "sources": [], "used_model": "fallback", "error_code": "gemini_not_configured"}

    try:
        answer = await asyncio.wait_for(
            run_in_threadpool(
                generate_answer,
                request.question,
                context,
                request.level or "intermediate",
                [{"role": message.role, "content": message.content} for message in request.history],
                notes_status,
            ),
            timeout=ANSWER_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        return {"answer": f"Gemini did not respond within {ANSWER_TIMEOUT_SECONDS} seconds. Please try again.",
                "sources": [], "used_model": "fallback", "error_code": "ai_timeout"}
    except GeminiTransportError as exc:
        message = "Gemini request timed out." if exc.error_type == "TimeoutError" else "Could not connect to Google Gemini. Check network, proxy, or firewall settings."
        return {"answer": message, "sources": [], "used_model": "fallback", "error_code": "gemini_network_error"}
    except GeminiAPIError as exc:
        if exc.status == 429:
            message = "Gemini rate limit or quota reached (HTTP 429). Wait before trying again and check AI Studio → Rate limits and Billing."
            code = "gemini_quota_exceeded"
        elif exc.status == 503:
            message = "Gemini is temporarily overloaded (HTTP 503). Please try again in a minute."
            code = "gemini_overloaded"
        else:
            message = f"Gemini rejected the request (HTTP {exc.status}). Check key permissions and model access."
            code = "gemini_api_error"
        return {"answer": message, "sources": [], "used_model": "fallback", "error_code": code}
    except GeminiEmptyResponse as exc:
        return {"answer": f"Gemini returned no answer ({exc.reason}). Try a shorter question.",
                "sources": [], "used_model": "fallback", "error_code": "gemini_empty_response"}

    if not answer:
        return {"answer": "Gemini returned no answer. Check its status and try again.",
                "sources": [], "used_model": "fallback", "error_code": "ai_unavailable"}
    return {"answer": answer, "sources": docs, "used_model": "gemini", "error_code": None}
