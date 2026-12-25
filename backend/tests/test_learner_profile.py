from uuid import uuid4

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core import supabase_client
from app.db.models import User
from app.db.session import Base


def test_learner_profile_updates_subjects(monkeypatch):
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)
    monkeypatch.setattr(supabase_client, "SessionLocal", session)
    monkeypatch.setattr(supabase_client, "engine", engine)
    user_id = str(uuid4())
    with session() as db:
        db.add(User(id=user_id, email="learner@example.com", name="Learner", subjects="[]"))
        db.commit()
    profile = supabase_client.update_learner_profile(user_id, "Student", "UG", "B.Tech.", ["Biology", "Math"])
    assert profile["name"] == "Student"
    assert profile["subjects"] == ["Biology", "Math"]
    assert supabase_client.get_planner_profile(user_id)["grade"] == "UG"
    engine.dispose()
