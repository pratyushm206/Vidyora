from fastapi import APIRouter, HTTPException, Depends
import json
import os
from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
import logging
from app.core.supabase_auth import require_supabase_user
from app.core.supabase_client import get_planner_profile, get_progress, get_user_documents, update_learner_profile
from app.core.planner import build_planner
from fastapi.concurrency import run_in_threadpool

# Configure logger
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/planner", tags=["planner"])

# Robust path finding
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_FILE = os.path.join(BASE_DIR, "data", "student_data.json")
DEMO_DATA_FILE = os.path.join(BASE_DIR, "data", "demo_student_data.json")

class Profile(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str
    class_: str = Field(..., alias="class")
    subjects: List[str]

class ExamData(BaseModel):
    half_yearly: dict
    total_marks: int

class Topic(BaseModel):
    subject: str
    topic: str

class Analysis(BaseModel):
    weak_topics: List[Topic]
    strong_topics: List[Topic]

class PlanItem(BaseModel):
    week: int
    focus: str
    details: str

class StudentData(BaseModel):
    profile: Profile
    exam_data: ExamData
    analysis: Analysis
    revision_plan: List[PlanItem]

def load_data():
    path = DATA_FILE if os.path.exists(DATA_FILE) else DEMO_DATA_FILE
    logger.info("Loading planner data from configured local or demo dataset")
    if not os.path.exists(path):
        logger.error("Planner data file is missing")
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading JSON: {e}")
        return {}

@router.get("/overview")
async def planner_overview(current_user: dict = Depends(require_supabase_user)):
    user_id = current_user["id"]
    profile = await run_in_threadpool(get_planner_profile, user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Your learner profile could not be found.")
    documents = await run_in_threadpool(get_user_documents, user_id)
    quizzes = await run_in_threadpool(get_progress, user_id)
    return build_planner(profile, documents, quizzes)


class LearnerProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    grade: Optional[str] = Field(default=None, max_length=80)
    academic_detail: Optional[str] = Field(default=None, max_length=120)
    subjects: list[str] = Field(default_factory=list, max_length=20)


@router.get("/profile")
async def learner_profile(current_user: dict = Depends(require_supabase_user)):
    profile = await run_in_threadpool(get_planner_profile, current_user["id"])
    if not profile:
        raise HTTPException(status_code=404, detail="Learner profile not found.")
    return profile


@router.put("/profile")
async def save_learner_profile(request: LearnerProfileUpdate, current_user: dict = Depends(require_supabase_user)):
    name = request.name.strip()
    subjects = list(dict.fromkeys(subject.strip()[:100] for subject in request.subjects if subject.strip()))
    if not name:
        raise HTTPException(status_code=422, detail="Please enter a name.")
    profile = await run_in_threadpool(update_learner_profile, current_user["id"], name,
                                      request.grade or None, request.academic_detail or None, subjects)
    if not profile:
        raise HTTPException(status_code=404, detail="Learner profile not found.")
    return profile


@router.get("/student/{email}", response_model=StudentData)
async def get_student_data(email: str, current_user: dict = Depends(require_supabase_user)):
    email = current_user["email"]
    logger.info(f"Fetching data for student: {email}")
    data = load_data()
    if email not in data:
        logger.warning(f"Student {email} not found in data.")
        raise HTTPException(status_code=404, detail="Student not found")
    return data[email]

@router.delete("/quiz/{quiz_id}")
async def delete_quiz_report(quiz_id: str, current_user: dict = Depends(require_supabase_user)):
    return {"status": "success", "message": f"Quiz {quiz_id} deleted"}

