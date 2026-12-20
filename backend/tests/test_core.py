import pytest
from app.core.knowledge_base import _chunk_text
from app.core.gemini import generate_answer

def test_chunk_text():
    text = "word " * 1000
    chunks = _chunk_text(text, chunk_size=100, overlap=10)
    assert len(chunks) > 0
    assert len(chunks[0].split()) <= 100

def test_gemini_mock(monkeypatch):
    monkeypatch.setattr("app.core.gemini._generate", lambda *args, **kwargs: "Mocked Answer")
    
    answer = generate_answer("Question", "Context")
    assert answer == "Mocked Answer"

def test_gemini_disabled(monkeypatch):
    monkeypatch.setattr("app.core.gemini.GEMINI_ENABLED", False)
    answer = generate_answer("Question", "Context")
    assert answer is None


def test_query_documents_applies_user_filter(monkeypatch):
    from app.core import knowledge_base

    class FakeCollection:
        def query(self, **kwargs):
            assert kwargs["where"] == {"user_id": "learner-1"}
            assert kwargs["n_results"] == 20
            return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    monkeypatch.setattr(knowledge_base, "collection", FakeCollection())
    assert knowledge_base.query_documents("biology", n_results=100, user_id="learner-1") == []
