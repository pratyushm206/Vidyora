from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.core.summaries import build_pdf_summary

router = APIRouter()


@router.post("/summaries/pdf")
async def summarize_pdf(
    file: UploadFile = File(...),
    level: str = Form("intermediate"),
    use_ai: bool = Form(True),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please choose a PDF file.")
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="The selected PDF is empty.")
    if len(contents) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be smaller than 15 MB.")
    try:
        return build_pdf_summary(contents, file.filename, level, use_ai)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not read this PDF: {exc}") from exc
