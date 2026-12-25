from app.db.session import SessionLocal, engine
from app.db.models import User, Quiz, Document, StudyConversation
from datetime import datetime
import json
import uuid


def get_planner_profile(user_id: str):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return None
        subjects = user.subjects or []
        if isinstance(subjects, str):
            try:
                subjects = json.loads(subjects)
            except json.JSONDecodeError:
                subjects = []
        return {
            "id": str(user.id), "name": user.name, "grade": user.grade,
            "academic_detail": user.academic_detail,
            "subjects": subjects if isinstance(subjects, list) else [],
        }
    finally:
        db.close()


def update_learner_profile(user_id: str, name: str, grade: str | None,
                           academic_detail: str | None, subjects: list[str]):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return None
        user.name = name
        user.grade = grade
        user.academic_detail = academic_detail
        user.subjects = json.dumps(subjects) if engine.dialect.name == "sqlite" else subjects
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
    return get_planner_profile(user_id)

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

def delete_quiz_result(quiz_id: str, user_id: str | None = None):
    db = SessionLocal()
    try:
        query = db.query(Quiz).filter(Quiz.id == quiz_id)
        if user_id:
            query = query.filter(Quiz.user_id == user_id)
        quiz = query.first()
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

def ensure_auth_profile(auth_user_id: str, email: str, name: str = "", grade: str | None = None, subjects: list | None = None, academic_detail: str | None = None):
    """Resolve the app profile linked to the authenticated Supabase user."""
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.auth_user_id == auth_user_id).first()
        if not user:
            user = db.query(User).filter(User.email == email).first()
            if user:
                user.auth_user_id = auth_user_id
            else:
                user = User(auth_user_id=auth_user_id, email=email, name=name, grade=grade, academic_detail=academic_detail, subjects=subjects or [])
                db.add(user)
        if name and not user.name:
            user.name = name
        if grade and not user.grade:
            user.grade = grade
        if academic_detail and not user.academic_detail:
            user.academic_detail = academic_detail
        if subjects and not user.subjects:
            user.subjects = json.dumps(subjects) if engine.dialect.name == "sqlite" else subjects
        db.commit()
        db.refresh(user)
        return {"id": str(user.id), "auth_user_id": auth_user_id, "email": user.email, "name": user.name}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def record_quiz_result(user_id: str, items_json: dict, score: int):
    db = SessionLocal()
    try:
        if isinstance(items_json, (dict, list)):
            items_value = items_json
        else:
            items_value = json.loads(items_json)
        if engine.dialect.name == "sqlite":
            items_value = json.dumps(items_value)
            
        quiz = Quiz(user_id=user_id, items_json=items_value, score=score)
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

def record_document(user_id: str, filename: str, source: str, file_size_bytes: int = 0, storage_path: str | None = None, content: str | None = None):
    db = SessionLocal()
    try:
        doc = Document(
            user_id=user_id,
            filename=filename,
            source=source,
            file_size_bytes=file_size_bytes,
            storage_path=storage_path,
            content=content,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return {
            "id": doc.id,
            "filename": doc.filename,
            "source": doc.source,
            "file_size_bytes": doc.file_size_bytes,
            "kind": "pdf" if doc.storage_path or (doc.filename or "").lower().endswith(".pdf") else "notes",
            "summarizable": bool(doc.storage_path or doc.content is not None or doc.filename == "Text Input"),
            "created_at": doc.created_at.isoformat(),
        }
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
                "file_size_bytes": d.file_size_bytes,
                "kind": "pdf" if d.storage_path or (d.filename or "").lower().endswith(".pdf") else "notes",
                "summarizable": bool(d.storage_path or d.content is not None or d.filename == "Text Input"),
                "viewable": bool(d.storage_path or d.content is not None or d.filename == "Text Input"),
                "created_at": d.created_at.isoformat()
            }
            for d in docs
        ]
    except Exception as e:
        print(f"DB Error: {e}")
        return []
    finally:
        db.close()

def get_user_storage_bytes(user_id: str) -> int:
    db = SessionLocal()
    try:
        from sqlalchemy import func
        total = db.query(func.coalesce(func.sum(Document.file_size_bytes), 0)).filter(
            Document.user_id == user_id
        ).scalar()
        return int(total or 0)
    finally:
        db.close()

def delete_study_conversation(user_id: str, conversation_id: str):
    db = SessionLocal()
    try:
        conversation = db.query(StudyConversation).filter(
            StudyConversation.id == conversation_id,
            StudyConversation.user_id == user_id,
        ).first()
        if not conversation:
            return False
        db.delete(conversation)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_study_conversations(user_id: str):
    db = SessionLocal()
    try:
        records = db.query(StudyConversation).filter(
            StudyConversation.user_id == user_id
        ).order_by(StudyConversation.updated_at.desc()).limit(30).all()
        results = []
        for item in records:
            messages = item.messages_json
            if isinstance(messages, str):
                try: messages = json.loads(messages)
                except json.JSONDecodeError: messages = []
            results.append({
                "id": str(item.id), "title": item.title, "messages": messages or [],
                "updatedAt": int(item.updated_at.timestamp() * 1000),
            })
        return results
    finally:
        db.close()

def save_study_conversation(user_id: str, conversation_id: str, title: str, messages: list):
    db = SessionLocal()
    try:
        conversation = db.query(StudyConversation).filter(
            StudyConversation.id == conversation_id,
            StudyConversation.user_id == user_id,
        ).first()
        message_value = json.dumps(messages) if engine.dialect.name == "sqlite" else messages
        if conversation:
            conversation.title = title
            conversation.messages_json = message_value
            conversation.updated_at = datetime.now()
        else:
            conversation = StudyConversation(
                id=conversation_id,
                user_id=user_id,
                title=title,
                messages_json=message_value,
            )
            db.add(conversation)
        db.commit()
        return {"id": str(conversation.id), "title": conversation.title}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def get_document_by_id(doc_id: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            return None
        return {
            "id": doc.id,
            "user_id": doc.user_id,
            "vector_user_id": str(doc.user_id),
            "storage_path": doc.storage_path,
            "content": doc.content,
            "file_size_bytes": doc.file_size_bytes,
            "filename": doc.filename,
            "source": doc.source,
        }
    finally:
        db.close()


def save_pdf_page_index(doc_id: str, user_id: str, content: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == user_id).first()
        if doc and doc.storage_path:
            doc.content = content
            db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def delete_document_record(doc_id: str, user_id: str | None = None):
    db = SessionLocal()
    try:
        query = db.query(Document).filter(Document.id == doc_id)
        if user_id:
            query = query.filter(Document.user_id == user_id)
        doc = query.first()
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

def update_document_note(doc_id: str, user_id: str, content: str, file_size_bytes: int):
    db = SessionLocal()
    try:
        note = db.query(Document).filter(
            Document.id == doc_id,
            Document.user_id == user_id,
            Document.storage_path.is_(None),
        ).first()
        if not note:
            return None
        note.content = content
        note.file_size_bytes = file_size_bytes
        db.commit()
        return {"id": note.id, "content": note.content, "file_size_bytes": note.file_size_bytes}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
