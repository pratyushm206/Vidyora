from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.core.supabase_auth import require_supabase_user
from app.core.supabase_client import get_study_conversations, save_study_conversation, delete_study_conversation

router = APIRouter(prefix="/conversations", tags=["Conversations"])


class ConversationMessage(BaseModel):
    id: Optional[str] = None
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=5000)
    sources: list[dict] = Field(default_factory=list, max_length=20)
    visuals: list[dict] = Field(default_factory=list, max_length=2)
    error: Optional[bool] = None
    retryQuestion: Optional[str] = Field(default=None, max_length=2000)


class SaveConversationRequest(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    messages: list[ConversationMessage] = Field(min_length=1, max_length=200)


@router.get("")
async def list_conversations(current_user: dict = Depends(require_supabase_user)):
    conversations = await run_in_threadpool(get_study_conversations, current_user["id"])
    return {"conversations": conversations}


@router.delete("/{conversation_id}")
async def remove_conversation(conversation_id: UUID, current_user: dict = Depends(require_supabase_user)):
    deleted = await run_in_threadpool(delete_study_conversation, current_user["id"], str(conversation_id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"status": "ok"}


@router.put("/{conversation_id}")
async def save_conversation(
    conversation_id: str,
    request: SaveConversationRequest,
    current_user: dict = Depends(require_supabase_user),
):
    try:
        UUID(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid conversation id.") from exc
    messages = [item.model_dump() for item in request.messages]
    saved = await run_in_threadpool(
        save_study_conversation,
        current_user["id"],
        conversation_id,
        request.title.strip(),
        messages,
    )
    return {"conversation": saved}
