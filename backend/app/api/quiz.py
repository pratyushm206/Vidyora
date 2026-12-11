from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import json
from app.core.gemini import generate_quiz_questions
from app.core.supabase_client import record_quiz_result, get_user_by_email

router = APIRouter()

class GenerateQuizRequest(BaseModel):
    username: str
    topic: str = "General Knowledge"
    num_questions: Optional[int] = 5
    level: Optional[str] = "intermediate"

class SubmitQuizRequest(BaseModel):
    username: str
    quiz_items: List[Dict[str, Any]]
    answers_map: Dict[str, int] # question_index -> selected_option_index

@router.post("/generate_quiz")
async def generate_quiz(request: GenerateQuizRequest):
    quiz_json_str = generate_quiz_questions(request.topic, request.num_questions, request.level)
    
    if not quiz_json_str:
        # Fallback mock quiz if Gemini fails
        return {
            "quiz": [
                {
                    "question": "Gemini is currently unavailable. What is 2+2?",
                    "options": ["3", "4", "5", "6"],
                    "answer_index": 1
                }
            ]
        }
        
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
                
            return {"quiz": quiz_data}
        else:
             raise ValueError("No JSON found in response")

    except (json.JSONDecodeError, ValueError) as e:
        print(f"Quiz Parsing Error: {e}\nRaw Output: {quiz_json_str}")
        raise HTTPException(status_code=500, detail="Failed to parse generated quiz. Please try again.")

@router.post("/submit_quiz")
async def submit_quiz(request: SubmitQuizRequest):
    score = 0
    total = len(request.quiz_items)
    
    for i, item in enumerate(request.quiz_items):
        correct_index = item.get("answer_index")
        user_answer = request.answers_map.get(str(i))
        if user_answer == correct_index:
            score += 1
            
    # Record to Supabase
    user = get_user_by_email(request.username)
    if user:
        record_quiz_result(user['id'], request.quiz_items, score)
    
    return {
        "score": score,
        "total": total,
        "percentage": (score / total) * 100 if total > 0 else 0,
        "feedback": f"You got {score} out of {total} correct!"
    }
