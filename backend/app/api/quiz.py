import asyncio
import logging
from fastapi import APIRouter, HTTPException, Depends
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
import json
from app.core.gemini import generate_quiz_questions
from app.core.knowledge_base import query_documents
from app.core.supabase_client import (
    record_quiz_result, get_user_documents,
)
from app.core.supabase_auth import require_supabase_user

router = APIRouter()
logger = logging.getLogger(__name__)
QUIZ_SEARCH_TIMEOUT_SECONDS = 45

class GenerateQuizRequest(BaseModel):
    username: Optional[str] = None
    topic: str = "General Knowledge"
    num_questions: Literal[3, 5, 7, 10] = 5
    level: Optional[str] = "intermediate"

class SubmitQuizRequest(BaseModel):
    username: Optional[str] = None
    quiz_items: List[Dict[str, Any]]
    answers_map: Dict[str, int] # question_index -> selected_option_index

@router.post("/generate_quiz")
async def generate_quiz(request: GenerateQuizRequest, current_user: dict = Depends(require_supabase_user)):
    user_id = current_user["id"]
    learner_documents = await run_in_threadpool(get_user_documents, current_user["id"])
    notes_status = "not_uploaded"
    docs = []

    if learner_documents:
        notes_status = "no_match"
        retrieval_query = request.topic.strip()
        if retrieval_query.lower() in {"", "general", "general knowledge"}:
            retrieval_query = "key concepts, definitions, facts, and processes in my study notes"
        try:
            docs = await asyncio.wait_for(
                run_in_threadpool(query_documents, retrieval_query, 6, user_id),
                timeout=QUIZ_SEARCH_TIMEOUT_SECONDS,
            )
            if docs:
                notes_status = "available"
        except asyncio.TimeoutError:
            notes_status = "retrieval_failed"
            logger.warning("Quiz note retrieval exceeded %ss", QUIZ_SEARCH_TIMEOUT_SECONDS)
        except Exception:
            notes_status = "retrieval_failed"
            logger.exception("Quiz note retrieval failed; generating without note context")

    context = "\n\n".join(f"[{doc['source']}] {doc['text']}" for doc in docs)
    quiz_json_str = await run_in_threadpool(
        generate_quiz_questions,
        request.topic,
        request.num_questions,
        request.level,
        context,
        notes_status,
    )
    
    if not quiz_json_str:
        raise HTTPException(status_code=503, detail="Quiz generation is currently unavailable. Check Gemini configuration and try again.")
        
    try:
        # Robust JSON extraction using regex
        import re
        match = re.search(r'\[.*\]', quiz_json_str, re.DOTALL)
        if not match:
             # Try finding a JSON object if array not found (sometimes Gemini returns a wrapper object)
            match = re.search(r'\{.*\}', quiz_json_str, re.DOTALL)
            
        if match:
            clean_json = match.group(0)
            quiz_data = json.loads(clean_json)
            
            # If it's a wrapper object with a "quiz" key, extract it
            if isinstance(quiz_data, dict) and "quiz" in quiz_data:
                quiz_data = quiz_data["quiz"]
                
            if not isinstance(quiz_data, list) or not quiz_data:
                raise ValueError("Quiz response must be a non-empty array")
            if len(quiz_data) < request.num_questions:
                raise ValueError("Quiz response contains fewer questions than requested")
            quiz_data = quiz_data[:request.num_questions]
            for item in quiz_data:
                if (not isinstance(item, dict)
                        or not isinstance(item.get("question"), str)
                        or not isinstance(item.get("options"), list)
                        or len(item["options"]) != 4
                        or not isinstance(item.get("answer_index"), int)
                        or not 0 <= item["answer_index"] < 4):
                    raise ValueError("Quiz item has an invalid shape")
            return {
                "quiz": quiz_data,
                "sources": sorted({doc["source"] for doc in docs if doc.get("source")}),
                "notes_status": notes_status,
            }
        else:
             raise ValueError("No JSON found in response")

    except (json.JSONDecodeError, ValueError) as e:
        print(f"Quiz parsing failed ({type(e).__name__})")
        raise HTTPException(status_code=500, detail="Failed to parse generated quiz. Please try again.")

@router.post("/submit_quiz")
async def submit_quiz(request: SubmitQuizRequest, current_user: dict = Depends(require_supabase_user)):
    score = 0
    total = len(request.quiz_items)
    
    for i, item in enumerate(request.quiz_items):
        correct_index = item.get("answer_index")
        user_answer = request.answers_map.get(str(i))
        if user_answer == correct_index:
            score += 1
            
    # Record to Supabase
    await run_in_threadpool(record_quiz_result, current_user["id"], request.quiz_items, score)
    
    return {
        "score": score,
        "total": total,
        "percentage": (score / total) * 100 if total > 0 else 0,
        "feedback": f"You got {score} out of {total} correct!"
    }
