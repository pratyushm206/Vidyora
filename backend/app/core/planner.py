"""Build a study schedule from the learner's available materials."""
import json


def build_planner(profile: dict, documents: list, quizzes: list) -> dict:
    subjects = [str(s).strip() for s in profile.get("subjects", []) if str(s).strip()]
    if not subjects:
        subjects = [str(d.get("source") or d.get("filename") or "").strip() for d in documents]
    subjects = list(dict.fromkeys(s for s in subjects if s))[:12]
    if not subjects:
        subjects = [profile.get("academic_detail") or "Your study material"]

    results = []
    for quiz in quizzes:
        items = quiz.get("items_json") or []
        if isinstance(items, str):
            try:
                items = json.loads(items)
            except json.JSONDecodeError:
                items = []
        total = len(items) if isinstance(items, list) else 0
        if total and isinstance(quiz.get("score"), (int, float)):
            results.append({"id": quiz.get("id"), "score": quiz["score"], "total": total,
                            "date": quiz.get("created_at")})

    phases = [
        ("Review", "Read your notes and list the key ideas."),
        ("Practice", "Try practice questions and review your mistakes."),
        ("Recall", "Explain the main concepts from memory, then check your notes."),
        ("Recap", "Take a mixed quiz and revisit anything that needs more practice."),
    ]
    weeks = []
    for index, (phase, action) in enumerate(phases):
        focus = subjects[index % len(subjects)] if len(subjects) > 1 else subjects[0]
        weeks.append({"week": index + 1, "focus": focus, "phase": phase, "details": action})
    return {"profile": profile, "weeks": weeks, "recent_quizzes": results,
            "document_count": len(documents)}
