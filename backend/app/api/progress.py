from fastapi import APIRouter, HTTPException, Depends
from app.core.supabase_client import get_progress, delete_quiz_result
from app.core.supabase_auth import require_supabase_user
from typing import Optional

router = APIRouter()

@router.get("/progress")
async def get_user_progress(username: Optional[str] = None, current_user: dict = Depends(require_supabase_user)):
    try:
        data = get_progress(current_user["id"])
        return {"status": "ok", "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/quiz/{quiz_id}")
async def delete_quiz(quiz_id: str, current_user: dict = Depends(require_supabase_user)):
    try:
        success = delete_quiz_result(quiz_id, current_user["id"])
        if success:
            return {"status": "ok", "message": "Quiz deleted"}
        else:
            raise HTTPException(status_code=404, detail="Quiz not found or could not be deleted")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
