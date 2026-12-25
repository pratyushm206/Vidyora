from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic import BaseModel, Field
from typing import Optional
from app.core.pdf_extraction import extract_pdf_pages
from app.core.pdf_visuals import encode_page_index
from app.core.supabase_client import (
    record_document,
    get_user_documents,
    get_document_by_id,
    delete_document_record,
    update_document_note,
)
from app.core.knowledge_base import add_document, delete_document_chunks, get_document_chunk_text, sanitize_text
from app.core.storage_limits import MAX_PDF_SIZE_BYTES, USER_STORAGE_LIMIT_BYTES
from app.core.supabase_client import get_user_storage_bytes
from app.core.supabase_auth import require_supabase_user
from app.core.supabase_storage import upload_private_pdf, download_private_pdf, delete_private_object
import uuid
from urllib.parse import quote

router = APIRouter()

class TextIngestRequest(BaseModel):
    text: str
    source: str
    user_id: Optional[str] = "global"


class UpdateNoteRequest(BaseModel):
    content: str = Field(min_length=1, max_length=5_000_000)

@router.post("/ingest_text")
async def ingest_text(request: TextIngestRequest, current_user: dict = Depends(require_supabase_user)):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content cannot be empty")
        
    try:
        real_user_id = current_user["id"]
        vector_user_id = real_user_id
        clean_text = sanitize_text(request.text)
        clean_source = sanitize_text(request.source).strip()
        if not clean_text.strip() or not clean_source:
            raise HTTPException(status_code=400, detail="Text and source must contain readable characters.")
        text_size = len(clean_text.encode("utf-8"))
        current_usage = get_user_storage_bytes(real_user_id) if real_user_id else 0
        if current_usage + text_size > USER_STORAGE_LIMIT_BYTES:
            remaining_mb = max(0, USER_STORAGE_LIMIT_BYTES - current_usage) / (1024 * 1024)
            raise HTTPException(
                status_code=413,
                detail=f"Your study library has a 100 MB storage limit. You have {remaining_mb:.1f} MB remaining.",
            )
        record = record_document(real_user_id, "Text Input", clean_source, text_size, content=clean_text)
        if not record:
            raise HTTPException(status_code=500, detail="Could not save the study note's storage record.")
        try:
            count = await run_in_threadpool(add_document, clean_text, clean_source, vector_user_id, record["id"])
        except Exception:
            delete_document_record(record["id"], real_user_id)
            raise
        
        return {"status": "ok", "added_chunks": count}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/ingest_pdf")
async def ingest_pdf(
    file: UploadFile = File(...),
    source: Optional[str] = Form(None),
    user_id: Optional[str] = Form(None),
    current_user: dict = Depends(require_supabase_user),
):
    if not file.filename or not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="File must be a PDF")
        
    # Check the individual PDF limit before reading it into memory.
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    
    if file_size > MAX_PDF_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="PDFs must be 50 MB or smaller.")

    real_user_id = current_user["id"]
    current_usage = get_user_storage_bytes(real_user_id) if real_user_id else 0
    if current_usage + file_size > USER_STORAGE_LIMIT_BYTES:
        remaining = max(0, USER_STORAGE_LIMIT_BYTES - current_usage)
        remaining_mb = remaining / (1024 * 1024)
        raise HTTPException(
            status_code=413,
            detail=f"Your study library has a 100 MB storage limit. You have {remaining_mb:.1f} MB remaining.",
        )
    
    try:
        contents = await file.read()
        pages = await run_in_threadpool(extract_pdf_pages, contents)
        text = sanitize_text("\n".join(page["text"] for page in pages)).strip()
        if not text:
            raise HTTPException(status_code=422, detail="No readable text was found, even after OCR. Try a clearer PDF or paste your notes as text.")
            
        final_source = sanitize_text(source or file.filename).strip()
        
        vector_user_id = real_user_id
        storage_path = f"{current_user['auth_user_id']}/{uuid.uuid4().hex}.pdf"
        await run_in_threadpool(upload_private_pdf, storage_path, contents)
        record = record_document(real_user_id, file.filename, final_source, file_size, storage_path,
                                 content=encode_page_index(pages))
        if not record:
            await run_in_threadpool(delete_private_object, storage_path)
            raise HTTPException(status_code=500, detail="Could not save the document's storage record.")
        try:
            count = await run_in_threadpool(add_document, text, final_source, vector_user_id, record["id"])
        except Exception:
            delete_document_record(record["id"], real_user_id)
            await run_in_threadpool(delete_private_object, storage_path)
            raise
        
        return {"status": "ok", "added_chunks": count}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/documents")
async def list_documents(username: Optional[str] = None, current_user: dict = Depends(require_supabase_user)):
    try:
        docs = get_user_documents(current_user["id"])
        return {"status": "ok", "documents": docs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/storage/usage")
async def storage_usage(username: Optional[str] = None, current_user: dict = Depends(require_supabase_user)):
    used = get_user_storage_bytes(current_user["id"])
    return {
        "used_bytes": used,
        "limit_bytes": USER_STORAGE_LIMIT_BYTES,
        "remaining_bytes": max(0, USER_STORAGE_LIMIT_BYTES - used),
    }


@router.get("/documents/{doc_id}/file")
async def view_document_file(doc_id: str, current_user: dict = Depends(require_supabase_user)):
    doc = await run_in_threadpool(get_document_by_id, doc_id)
    if not doc or str(doc["user_id"]) != str(current_user["id"]):
        raise HTTPException(status_code=404, detail="Document not found.")
    if not doc.get("storage_path"):
        raise HTTPException(status_code=409, detail="The original PDF is not stored. Upload it again from Materials.")
    try:
        contents = await run_in_threadpool(download_private_pdf, doc["storage_path"])
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not retrieve this PDF from your library.") from exc
    filename = quote(doc.get("filename") or "study-material.pdf")
    return Response(
        content=contents,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename*=UTF-8''{filename}"},
    )


@router.get("/documents/{doc_id}/content")
async def view_document_content(doc_id: str, current_user: dict = Depends(require_supabase_user)):
    doc = await run_in_threadpool(get_document_by_id, doc_id)
    if not doc or str(doc["user_id"]) != str(current_user["id"]):
        raise HTTPException(status_code=404, detail="Study note not found.")
    if doc.get("storage_path"):
        raise HTTPException(status_code=409, detail="PDF files are opened in the document viewer.")
    content = doc.get("content") or await run_in_threadpool(
        get_document_chunk_text, doc["source"], str(current_user["id"]), doc_id
    )
    if not content:
        raise HTTPException(status_code=409, detail="This older note has no stored text. Add it again from Materials.")
    return {"id": doc_id, "source": doc["source"], "content": content}


@router.put("/documents/{doc_id}/content")
async def edit_document_content(
    doc_id: str,
    request: UpdateNoteRequest,
    current_user: dict = Depends(require_supabase_user),
):
    doc = await run_in_threadpool(get_document_by_id, doc_id)
    if not doc or str(doc["user_id"]) != str(current_user["id"]):
        raise HTTPException(status_code=404, detail="Study note not found.")
    if doc.get("storage_path"):
        raise HTTPException(status_code=409, detail="PDF files cannot be edited here. Add or edit pasted notes instead.")
    content = sanitize_text(request.content).strip()
    if not content:
        raise HTTPException(status_code=400, detail="A note cannot be empty.")
    new_size = len(content.encode("utf-8"))
    total_usage = await run_in_threadpool(get_user_storage_bytes, current_user["id"])
    if total_usage - int(doc.get("file_size_bytes") or 0) + new_size > USER_STORAGE_LIMIT_BYTES:
        raise HTTPException(status_code=413, detail="This edit would exceed your 100 MB library limit.")

    original = doc.get("content") or await run_in_threadpool(
        get_document_chunk_text, doc["source"], str(current_user["id"]), doc_id
    )
    await run_in_threadpool(delete_document_chunks, doc["source"], str(current_user["id"]), doc_id)
    try:
        await run_in_threadpool(add_document, content, doc["source"], str(current_user["id"]), doc_id)
        saved = await run_in_threadpool(update_document_note, doc_id, str(current_user["id"]), content, new_size)
        if not saved:
            raise RuntimeError("Could not update this note.")
    except Exception as exc:
        await run_in_threadpool(delete_document_chunks, doc["source"], str(current_user["id"]), doc_id)
        if original:
            await run_in_threadpool(add_document, original, doc["source"], str(current_user["id"]), doc_id)
        raise HTTPException(status_code=500, detail="Could not save the edited note. Your previous text was restored.") from exc
    return {"status": "ok", "id": doc_id, "file_size_bytes": new_size}

@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, current_user: dict = Depends(require_supabase_user)):
    try:
        # Get document to find source and user_id
        doc = get_document_by_id(doc_id)
        
        if not doc or str(doc["user_id"]) != str(current_user["id"]):
            raise HTTPException(status_code=404, detail="Document not found")

        if doc.get("storage_path"):
            await run_in_threadpool(delete_private_object, doc["storage_path"])
            
        await run_in_threadpool(
            delete_document_chunks, doc['source'], doc['vector_user_id'], doc_id
        )
        success = delete_document_record(doc_id, current_user["id"])
        
        if success:
            return {"status": "ok", "message": "Document deleted"}
        else:
            raise HTTPException(status_code=500, detail="Failed to delete document record")
            
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

