from app.db.session import SessionLocal
from app.db.models import User, Quiz, Document
from datetime import datetime
import json
import uuid

# Re-implement functions using SQLAlchemy

def get_user_by_email(email: str):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            return {"id": user.id, "email": user.email, "name": user.name}
        return None
    except Exception as e:
        print(f"DB Error: {e}")
        return None
    finally:
        db.close()

def delete_quiz_result(quiz_id: str):
    db = SessionLocal()
    try:
        quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
        if quiz:
            db.delete(quiz)
            db.commit()
            return True
        return False
    except Exception as e:
        print(f"DB Error: {e}")
        db.rollback()
        return False
    finally:
        db.close()

def create_user(email: str, name: str):
    db = SessionLocal()
    try:
        user = User(email=email, name=name)
        db.add(user)
        db.commit()
        db.refresh(user)
        return {"id": user.id, "email": user.email, "name": user.name}
    except Exception as e:
        print(f"DB Error: {e}")
        db.rollback()
        return None
    finally:
        db.close()

def record_quiz_result(user_id: str, items_json: dict, score: int):
    db = SessionLocal()
    try:
        # items_json is passed as dict, but we store as string in SQLite if needed
        # Actually models.py says items_json is Text, so we dump it.
        # But wait, if items_json is passed as dict, we dump. If string, we verify.
        if isinstance(items_json, (dict, list)):
            items_str = json.dumps(items_json)
        else:
            items_str = items_json
            
        quiz = Quiz(user_id=user_id, items_json=items_str, score=score)
        db.add(quiz)
        db.commit()
    except Exception as e:
        print(f"DB Error: {e}")
        db.rollback()
    finally:
        db.close()

def get_progress(user_id: str):
    db = SessionLocal()
    try:
        quizzes = db.query(Quiz).filter(Quiz.user_id == user_id).order_by(Quiz.created_at.desc()).limit(10).all()
        # Convert to list of dicts
        return [
            {
                "id": q.id,
                "score": q.score,
                "created_at": q.created_at.isoformat(),
                "items_json": q.items_json # Should be string or json depending on usage
            }
            for q in quizzes
        ]
    except Exception as e:
        print(f"DB Error: {e}")
        return []
    finally:
        db.close()

def record_document(user_id: str, filename: str, source: str):
    db = SessionLocal()
    try:
        doc = Document(user_id=user_id, filename=filename, source=source)
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return {"id": doc.id, "filename": doc.filename, "source": doc.source, "created_at": doc.created_at.isoformat()}
    except Exception as e:
        print(f"DB Error: {e}")
        db.rollback()
        return None
    finally:
        db.close()

def get_user_documents(user_id: str):
    db = SessionLocal()
    try:
        docs = db.query(Document).filter(Document.user_id == user_id).order_by(Document.created_at.desc()).all()
        return [
            {
                "id": d.id,
                "filename": d.filename,
                "source": d.source,
                "created_at": d.created_at.isoformat()
            }
            for d in docs
        ]
    except Exception as e:
        print(f"DB Error: {e}")
        return []
    finally:
        db.close()

def delete_document_record(doc_id: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            db.delete(doc)
            db.commit()
            return True
        return False
    except Exception as e:
        print(f"DB Error: {e}")
        db.rollback()
        return False
    finally:
        db.close()
