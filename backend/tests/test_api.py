import asyncio
import time

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

import app.api.ask as ask_api
import app.api.ingest as ingest_api
from app.main import app

client = TestClient(app)
TEST_USER = {"id": "00000000-0000-0000-0000-000000000001"}


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ingest_text(monkeypatch):
    monkeypatch.setattr(ingest_api, "get_user_storage_bytes", lambda user_id: 0)
    monkeypatch.setattr(ingest_api, "record_document", lambda *args, **kwargs: {"id": "test-doc"})
    monkeypatch.setattr(ingest_api, "add_document", lambda *args: 1)
    request = ingest_api.TextIngestRequest(
        text="This is a test document about Python programming.", source="test_doc"
    )
    result = asyncio.run(ingest_api.ingest_text(request, current_user=TEST_USER))
    assert result == {"status": "ok", "added_chunks": 1}


def test_ask_fallback(monkeypatch):
    monkeypatch.setattr(ask_api, "get_user_documents", lambda user_id: [])
    monkeypatch.setattr(ask_api, "GEMINI_ENABLED", True)
    monkeypatch.setattr(ask_api, "GEMINI_API_KEY", "test-value")
    monkeypatch.setattr(ask_api, "generate_answer", lambda *args: None)
    result = asyncio.run(ask_api.ask(
        ask_api.AskRequest(question="What is this document about?"), current_user=TEST_USER
    ))
    assert result["sources"] == []
    assert result["error_code"] == "ai_unavailable"


def test_ask_search_timeout(monkeypatch):
    observed = {}

    def capture_answer(question, context, level, history, notes_status):
        observed["notes_status"] = notes_status
        return None

    monkeypatch.setattr(ask_api, "SEARCH_TIMEOUT_SECONDS", 0.01)
    monkeypatch.setattr(ask_api, "get_user_documents", lambda user_id: [{"id": "test-doc"}])
    monkeypatch.setattr(ask_api, "query_documents", lambda *args: time.sleep(0.1))
    monkeypatch.setattr(ask_api, "GEMINI_ENABLED", True)
    monkeypatch.setattr(ask_api, "GEMINI_API_KEY", "test-value")
    monkeypatch.setattr(ask_api, "generate_answer", capture_answer)
    result = asyncio.run(ask_api.ask(
        ask_api.AskRequest(question="Explain this"), current_user=TEST_USER
    ))
    assert result["error_code"] == "ai_unavailable"
    assert observed["notes_status"] == "retrieval_failed"


def test_ask_limits_input():
    with pytest.raises(ValidationError):
        ask_api.AskRequest(question="x" * 2001)
    with pytest.raises(ValidationError):
        ask_api.AskRequest(question="valid", top_k=9)
