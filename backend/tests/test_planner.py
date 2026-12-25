from app.core.planner import build_planner


def test_plan_uses_library_when_subjects_are_missing():
    plan = build_planner({"id": "learner", "subjects": []},
                         [{"source": "Deep Learning"}],
                         [{"id": "quiz", "score": 3, "items_json": "[{}, {}, {}, {}]"}])
    assert len(plan["weeks"]) == 4
    assert all(week["focus"] == "Deep Learning" for week in plan["weeks"])
    assert plan["recent_quizzes"][0]["total"] == 4
    assert plan["document_count"] == 1


def test_new_learner_gets_a_plan_without_sample_records():
    plan = build_planner({"id": "new", "subjects": [], "academic_detail": None}, [], [])
    assert len(plan["weeks"]) == 4
    assert plan["weeks"][0]["focus"] == "Your study material"
    assert plan["recent_quizzes"] == []
