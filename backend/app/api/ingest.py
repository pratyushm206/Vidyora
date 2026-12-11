from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel
from typing import Optional
import io
from pypdf import PdfReader
from app.core.supabase_client import record_document, get_user_documents, delete_document_record, get_user_by_email
from app.core.knowledge_base import add_document, delete_document_chunks

router = APIRouter()

class TextIngestRequest(BaseModel):
    text: str
    source: str
    user_id: Optional[str] = "global"

@router.post("/ingest_text")
async def ingest_text(request: TextIngestRequest):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content cannot be empty")
        
    try:
        count = add_document(request.text, request.source, request.user_id)
        
        # Record in Supabase
        real_user_id = request.user_id
        user = get_user_by_email(request.user_id)
        if user:
            real_user_id = user['id']
            
        record_document(real_user_id, "Text Input", request.source)
        
        return {"status": "ok", "added_chunks": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/ingest_pdf")
async def ingest_pdf(
    file: UploadFile = File(...),
    source: Optional[str] = Form(None),
    user_id: Optional[str] = Form("global")
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="File must be a PDF")
        
    # Check file size (limit to 10MB)
    MAX_FILE_SIZE = 10 * 1024 * 1024 # 10MB
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")
    
    try:
        contents = await file.read()
        pdf_file = io.BytesIO(contents)
        reader = PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
            
        final_source = source or file.filename
        
        # Add to vector store
        count = add_document(text, final_source, user_id)
        
        # Record in Supabase
        # We need to resolve the user_id if it's an email (which it is currently 'rohan@genai.tutor' or 'user')
        # But wait, the frontend sends 'user' or 'rohan@genai.tutor' as user_id form field.
        # We should try to resolve it to a real ID if possible, or just store what we get if we are consistent.
        # Let's resolve it to be safe and consistent with progress.
        
        real_user_id = user_id
        user = get_user_by_email(user_id)
        if user:
            real_user_id = user['id']
            
        record_document(real_user_id, file.filename, final_source)
        
        return {"status": "ok", "added_chunks": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/documents")
async def list_documents(username: str):
    try:
        # Resolve username (email) to user_id
        user = get_user_by_email(username)
        if not user:
             return {"status": "ok", "documents": []}
             
        docs = get_user_documents(user['id'])
        return {"status": "ok", "documents": docs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    try:
        # Get document to find source and user_id
        from app.core.supabase_client import get_document_by_id
        doc = get_document_by_id(doc_id)
        
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
            
        print(f"Deleting document: {doc_id}")
        # Delete from ChromaDB
        print("Deleting from ChromaDB...")
        await run_in_threadpool(delete_document_chunks, doc['source'], doc['user_id'])
        print("Deleted from ChromaDB")
        
        # Delete from Supabase
        print("Deleting from Supabase...")
        success = delete_document_record(doc_id)
        print(f"Deleted from Supabase: {success}")
        
        if success:
            return {"status": "ok", "message": "Document deleted"}
        else:
            raise HTTPException(status_code=500, detail="Failed to delete document record")
            
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

