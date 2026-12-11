import pytest
from app.core.knowledge_base import _chunk_text
from app.core.gemini import generate_answer

def test_chunk_text():
    text = "word " * 1000
    chunks = _chunk_text(text, chunk_size=100, overlap=10)
    assert len(chunks) > 0
    assert len(chunks[0].split()) <= 100

def test_gemini_mock(monkeypatch):
    # Mock the model
    class MockResponse:
        text = "Mocked Answer"
        
    class MockModel:
        def generate_content(self, *args, **kwargs):
            return MockResponse()
            
    monkeypatch.setattr("app.core.gemini.model", MockModel())
    
    answer = generate_answer("Question", "Context")
    assert answer == "Mocked Answer"

def test_gemini_disabled(monkeypatch):
    monkeypatch.setattr("app.core.gemini.model", None)
    answer = generate_answer("Question", "Context")
    assert answer is None
