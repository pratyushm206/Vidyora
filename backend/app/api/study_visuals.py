from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.core.pdf_visuals import encode_page_index, find_visual_pages, read_page_index, render_page
from app.core.supabase_auth import require_supabase_user
from app.core.supabase_client import get_document_by_id, get_user_documents, save_pdf_page_index
from app.core.supabase_storage import download_private_pdf

router = APIRouter(prefix="/study/visuals", tags=["Study visuals"])


class VisualRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    sources: list[str] = Field(default_factory=list, max_length=8)


@router.post("")
async def study_visuals(request: VisualRequest, current_user: dict = Depends(require_supabase_user)):
    user_id = current_user["id"]
    documents = await run_in_threadpool(get_user_documents, user_id)
    matches = [doc for doc in documents if doc.get("kind") == "pdf"
               and (doc.get("source") in request.sources or doc.get("filename") in request.sources)]
    visuals = []
    for item in matches[:3]:
        try:
            doc = await run_in_threadpool(get_document_by_id, item["id"])
            if not doc or str(doc["user_id"]) != str(user_id) or not doc.get("storage_path"):
                continue
            contents = await run_in_threadpool(download_private_pdf, doc["storage_path"])
            index = read_page_index(doc.get("content"))
            pages, index = await run_in_threadpool(find_visual_pages, contents, request.question, index)
            if not doc.get("content"):
                await run_in_threadpool(save_pdf_page_index, doc["id"], user_id, encode_page_index(index))
            visuals.extend({"document_id": str(doc["id"]), "page": page,
                            "source": doc.get("source") or doc["filename"]} for page in pages)
        except Exception:
            # A missing preview should not prevent the text answer from being used.
            continue
        if len(visuals) >= 2:
            break
    return {"visuals": visuals[:2]}


@router.get("/{document_id}/{page}")
async def study_visual_page(document_id: UUID, page: int, current_user: dict = Depends(require_supabase_user)):
    doc = await run_in_threadpool(get_document_by_id, str(document_id))
    if not doc or str(doc["user_id"]) != str(current_user["id"]) or not doc.get("storage_path"):
        raise HTTPException(status_code=404, detail="Study PDF not found.")
    try:
        contents = await run_in_threadpool(download_private_pdf, doc["storage_path"])
        image = await run_in_threadpool(render_page, contents, page)
    except Exception as exc:
        raise HTTPException(status_code=422, detail="This PDF page could not be displayed.") from exc
    return Response(content=image, media_type="image/png")
