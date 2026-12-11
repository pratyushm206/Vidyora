from fastapi import APIRouter, HTTPException
import json
import os
from pydantic import BaseModel, Field
from typing import List, Optional
import logging

# Configure logger
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/planner", tags=["planner"])

# Robust path finding
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_FILE = os.path.join(BASE_DIR, "data", "student_data.json")

class Profile(BaseModel):
    name: str
    class_: str = Field(..., alias="class")
    subjects: List[str]

    class Config:
        allow_population_by_field_name = True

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
    logger.info(f"Loading data from: {DATA_FILE}")
    if not os.path.exists(DATA_FILE):
        logger.error(f"Data file not found at: {DATA_FILE}")
        return {}
    try:
        with open(DATA_FILE, "r") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading JSON: {e}")
        return {}

@router.get("/student/{email}", response_model=StudentData)
async def get_student_data(email: str):
    logger.info(f"Fetching data for student: {email}")
    data = load_data()
    if email not in data:
        logger.warning(f"Student {email} not found in data.")
        raise HTTPException(status_code=404, detail="Student not found")
    return data[email]

@router.delete("/quiz/{quiz_id}")
async def delete_quiz_report(quiz_id: str):
    return {"status": "success", "message": f"Quiz {quiz_id} deleted"}

