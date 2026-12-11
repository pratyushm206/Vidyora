# Vidyora architecture and current limitations

## Runtime architecture

```mermaid
flowchart LR
    Learner --> React[React + Vite]
    React -->|/api via Vite proxy| FastAPI[FastAPI]
    FastAPI -->|PDF text extraction and chunking| Chroma[Local ChromaDB]
    FastAPI -->|Local embeddings| Embeddings[Sentence Transformers]
    FastAPI -->|Optional answer / quiz / summary generation| Gemini[Google Gemini API]
    FastAPI -->|SQLAlchemy| SQL[(SQLite by default)]
    FastAPI --> Planner[Local sample planner JSON]
```

## Data flow

### Material ingestion and question answering

PDFs are parsed with `pypdf`; text and pasted notes are split into overlapping chunks, embedded locally, and saved to ChromaDB. Study questions query the vector collection and pass retrieved context to Gemini when enabled. The implementation is a prototype: retrieval is not consistently scoped to a verified user, and answers may fall back to general knowledge.

### Structured summaries

The summary API extracts selectable page text, image objects exposed by `pypdf`, table-like aligned text rows, and possible process sentences. It builds a local extractive outline when Gemini is disabled or unavailable. When enabled, Gemini receives a small selection of extracted text to shape a concise outline. It does not receive the whole PDF or extracted image pixels. Page-level rendering, OCR, and robust chart/diagram interpretation are not implemented.

### Quizzes and progress

Gemini can generate topic quizzes. Quiz records are stored through SQLAlchemy. SQLite is the default database; a SQLAlchemy-compatible `DATABASE_URL` can be configured for other databases. Planner data currently comes from `backend/data/student_data.json` and is sample content rather than a personalized service.

## Important deployment limitations

- Some screens submit a fixed demo username. There is no real sign-in or identity verification.
- Chroma retrieval currently does not reliably apply the requested user filter. Treat the app as a single-user local prototype.
- Document deletion, progress access, and other API operations are not protected by authenticated authorization.
- Local SQLite and Chroma files require persistent storage when deployed.
- CORS must be restricted to the real frontend origin in deployment.
- PDF text extraction works best on digitally generated PDFs; scanned pages and complex vector diagrams need OCR/page rendering.
- Gemini calls need a server-side API key and may incur provider usage charges.

Resolve identity, tenant isolation, persistent storage, request limits, migration strategy, monitoring, and deployment secrets before public multi-user use.
