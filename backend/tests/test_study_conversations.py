from uuid import uuid4

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core import supabase_client
from app.db.models import User
from app.db.session import Base


def test_study_chat_can_be_saved_listed_and_deleted(monkeypatch):
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)
    monkeypatch.setattr(supabase_client, "SessionLocal", session)
    monkeypatch.setattr(supabase_client, "engine", engine)
    user_id, chat_id = str(uuid4()), str(uuid4())
    with session() as db:
        db.add(User(id=user_id, email="learner@example.com", name="Learner", subjects="[]"))
        db.commit()
    supabase_client.save_study_conversation(user_id, chat_id, "Neural networks",
                                             [{"role": "user", "content": "Explain neurons"}])
    assert supabase_client.get_study_conversations(user_id)[0]["title"] == "Neural networks"
    assert supabase_client.delete_study_conversation(user_id, chat_id)
    assert supabase_client.get_study_conversations(user_id) == []
    engine.dispose()
