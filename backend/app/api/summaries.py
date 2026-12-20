from fastapi import APIRouter, File, Form, HTTPException, UploadFile, Depends
from fastapi.concurrency import run_in_threadpool

from app.core.summaries import build_pdf_summary, build_text_summary
from app.core.storage_limits import MAX_PDF_SIZE_BYTES
from app.core.supabase_auth import require_supabase_user
from app.core.supabase_client import get_document_by_id
from app.core.knowledge_base import get_document_chunk_text
from app.core.supabase_storage import download_private_pdf

router = APIRouter()


@router.post("/summaries/pdf")
async def summarize_pdf(
    file: UploadFile = File(...),
    level: str = Form("intermediate"),
    use_ai: bool = Form(True),
    current_user: dict = Depends(require_supabase_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please choose a PDF file.")
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="The selected PDF is empty.")
    if len(contents) > MAX_PDF_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="PDFs must be 50 MB or smaller.")
    try:
        return await run_in_threadpool(build_pdf_summary, contents, file.filename, level, use_ai)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not read this PDF: {exc}") from exc


@router.post("/summaries/document/{document_id}")
async def summarize_library_document(
    document_id: str,
    level: str = Form("intermediate"),
    use_ai: bool = Form(True),
    current_user: dict = Depends(require_supabase_user),
):
    document = await run_in_threadpool(get_document_by_id, document_id)
    if not document or str(document["user_id"]) != str(current_user["id"]):
        raise HTTPException(status_code=404, detail="Study material not found in your library.")

    try:
        if document.get("storage_path"):
            contents = await run_in_threadpool(download_private_pdf, document["storage_path"])
            if len(contents) > MAX_PDF_SIZE_BYTES:
                raise HTTPException(status_code=413, detail="PDFs must be 50 MB or smaller.")
            return await run_in_threadpool(
                build_pdf_summary, contents, document["filename"], level, use_ai
            )

        note_text = document.get("content") or await run_in_threadpool(
            get_document_chunk_text, document["source"], str(current_user["id"]), document_id
        )
        if not note_text.strip():
            raise HTTPException(
                status_code=409,
                detail="This older library item has no stored source text. Add it again from Materials to summarize it.",
            )
        return await run_in_threadpool(
            build_text_summary,
            note_text,
            document.get("source") or document.get("filename") or "Study notes",
            level,
            use_ai,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not summarize this library item: {exc}") from exc
