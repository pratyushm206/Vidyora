from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Uuid
from sqlalchemy import JSON as SQLJSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
from .session import Base

UUID_TYPE = Uuid(as_uuid=False).with_variant(String, "sqlite")
QUIZ_ITEMS_TYPE = SQLJSON().with_variant(JSONB, "postgresql").with_variant(Text, "sqlite")
PROFILE_SUBJECTS_TYPE = SQLJSON().with_variant(JSONB, "postgresql").with_variant(Text, "sqlite")


def utc_now():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(UUID_TYPE, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, index=True)
    name = Column(String)
    grade = Column(String, nullable=True)
    academic_detail = Column(String, nullable=True)
    subjects = Column(PROFILE_SUBJECTS_TYPE, nullable=False, default=list)
    auth_user_id = Column(UUID_TYPE, unique=True, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    quizzes = relationship("Quiz", back_populates="user")
    documents = relationship("Document", back_populates="user")

class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(UUID_TYPE, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID_TYPE, ForeignKey("users.id"))
    items_json = Column(QUIZ_ITEMS_TYPE, nullable=False)
    score = Column(Integer)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    user = relationship("User", back_populates="quizzes")

class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID_TYPE, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID_TYPE, ForeignKey("users.id"))
    filename = Column(String)
    source = Column(String)
    file_size_bytes = Column(Integer, nullable=False, default=0)
    storage_path = Column(String, nullable=True)
    content = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    user = relationship("User", back_populates="documents")


class StudyConversation(Base):
    __tablename__ = "study_conversations"

    id = Column(UUID_TYPE, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID_TYPE, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String, nullable=False)
    messages_json = Column(QUIZ_ITEMS_TYPE, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
