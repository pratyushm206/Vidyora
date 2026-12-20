import pytest
from app.core.knowledge_base import _chunk_text
from app.core.gemini import generate_answer

def test_chunk_text():
    text = "word " * 1000
    chunks = _chunk_text(text, chunk_size=100, overlap=10)
    assert len(chunks) > 0
    assert len(chunks[0].split()) <= 100

def test_gemini_mock(monkeypatch):
    monkeypatch.setattr("app.core.gemini.GEMINI_ENABLED", True)
    monkeypatch.setattr("app.core.gemini.GEMINI_API_KEY", "test-value")
    monkeypatch.setattr("app.core.gemini._generate", lambda *args, **kwargs: "Mocked Answer")
    
    answer = generate_answer("Question", "Context")
    assert answer == "Mocked Answer"

def test_gemini_disabled(monkeypatch):
    monkeypatch.setattr("app.core.gemini.GEMINI_ENABLED", False)
    answer = generate_answer("Question", "Context")
    assert answer is None


def test_query_documents_applies_user_filter(monkeypatch):
    from app.core import knowledge_base
    from unittest.mock import MagicMock

    engine = MagicMock()
    connection = engine.begin.return_value.__enter__.return_value
    connection.execute.return_value.mappings.return_value.all.return_value = []
    model = MagicMock()
    model.encode.return_value = [[0.1, 0.2]]
    monkeypatch.setattr(knowledge_base, "engine", engine)
    monkeypatch.setattr(knowledge_base, "_get_embedding_model", lambda: model)
    assert knowledge_base.query_documents("biology", n_results=100, user_id="learner-1") == []
    statement, parameters = connection.execute.call_args.args
    assert "user_id" in str(statement)
    assert parameters["user_id"] == "learner-1"
    assert parameters["limit"] == 20
