from fastapi import APIRouter, HTTPException
from app.core.supabase_client import get_progress, get_user_by_email
from typing import Optional

router = APIRouter()

@router.get("/progress")
async def get_user_progress(username: str):
    # The frontend sends the username (email).
    # We need to look up the user_id from this email to fetch progress.
    
    try:
        user = get_user_by_email(username)
        if not user:
            # If user not found, return empty data or handle gracefully
            return {"status": "ok", "data": []}
            
        user_id = user['id']
        data = get_progress(user_id)
        return {"status": "ok", "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/quiz/{quiz_id}")
async def delete_quiz(quiz_id: str):
    from app.core.supabase_client import delete_quiz_result
    try:
        success = delete_quiz_result(quiz_id)
        if success:
            return {"status": "ok", "message": "Quiz deleted"}
        else:
            raise HTTPException(status_code=404, detail="Quiz not found or could not be deleted")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
