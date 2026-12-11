from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.knowledge_base import query_documents
from app.core.gemini import generate_answer

router = APIRouter()

class AskRequest(BaseModel):
    question: str
    username: Optional[str] = None
    top_k: Optional[int] = 4
    level: Optional[str] = "intermediate"

class Source(BaseModel):
    source: str
    text: str
    score: float

class AskResponse(BaseModel):
    answer: str
    sources: List[Source]
    used_model: str

@router.post("/ask", response_model=AskResponse)
async def ask(request: AskRequest):
    # 1. Retrieve relevant documents
    docs = query_documents(request.question, n_results=request.top_k)
    
    # 2. Construct context
    context = "\n\n".join([f"[Source: {d['source']}]\n{d['text']}" for d in docs])
    
    # 3. Generate answer
    answer = generate_answer(request.question, context, request.level)
    
    used_model = "gemini"
    if answer is None:
        # Fallback to a polite error message instead of raw context dump
        used_model = "error_fallback"
        answer = "I'm currently experiencing high traffic or connection issues. Please try asking again in a moment."

    return {
        "answer": answer,
        "sources": docs,
        "used_model": used_model
    }
