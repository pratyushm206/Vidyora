from fastapi.testclient import TestClient
from app.main import app
from app.core.knowledge_base import collection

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

def test_ask_fallback():
    # Assuming Gemini is mocked or disabled in test env, or we check structure
    response = client.post("/ask", json={
        "question": "What is this document about?",
        "top_k": 1
    })
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "sources" in data
    assert len(data["sources"]) > 0
