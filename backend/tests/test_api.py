from fastapi.testclient import TestClient
from app.main import app
from app.core.knowledge_base import collection
import app.api.ask as ask_api

client = TestClient(app)

def setup_module():
    # Clear collection before tests
    try:
        collection.delete(where={})
    except:
        pass

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_ingest_text():
    response = client.post("/ingest_text", json={
        "text": "This is a test document about Python programming.",
        "source": "test_doc",
        "user_id": "test_user"
    })
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["added_chunks"] > 0

def test_ask_fallback(monkeypatch):
    monkeypatch.setattr(ask_api, "generate_answer", lambda *args: None)
    response = client.post("/ask", json={
        "question": "What is this document about?",
        "username": "test_user",
        "top_k": 1
    })
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "sources" in data
    assert data["sources"] == []
    assert data["error_code"] == "ai_unavailable"
    assert "try again" in data["answer"].lower()

def test_ask_search_timeout(monkeypatch):
    import time
    monkeypatch.setattr(ask_api, "SEARCH_TIMEOUT_SECONDS", 0.01)
    monkeypatch.setattr(ask_api, "query_documents", lambda *args: time.sleep(0.1))
    response = client.post("/ask", json={"question": "Explain this", "username": "test_user"})
    assert response.status_code == 200
    assert response.json()["error_code"] == "notes_timeout"

def test_ask_limits_input():
    too_long = client.post("/ask", json={"question": "x" * 2001})
    too_many_sources = client.post("/ask", json={"question": "valid", "top_k": 9})
    assert too_long.status_code == 422
    assert too_many_sources.status_code == 422
