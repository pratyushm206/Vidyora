# Vidyora

Vidyora is a learning app that helps students study their own notes. Add text or PDF material, ask questions, make practice quizzes, review learning progress, and create a structured study summary.

> **Project status:** this is an actively developed starter, not a production-hardened service. Authentication, per-user data isolation, reliable PDF page rendering/OCR, and deployment-grade storage still need work before public multi-user use. See [Architecture and limitations](architecture.md).

## What it does

- Ingests pasted text and PDFs into a local Chroma vector collection using Sentence Transformers embeddings.
- Retrieves related chunks for study questions and can ask Google Gemini to explain them.
- Creates PDF study summaries with a local text extraction path and an optional, short Gemini outline.
- Shows extracted key points, terms, process cues, table-like rows, and extractable embedded images.
- Generates practice quizzes and keeps quiz progress in a local SQL database.
- Includes a sample study planner screen backed by local sample data.

The summary endpoint does not need Gemini when its optional AI outline is switched off. PDF scans and vector-based page layouts are not OCR'd or rendered as full page images yet, so review the original PDF for those visuals.

## Technology

- **Frontend:** React, Vite, Tailwind CSS
- **API:** Python, FastAPI
- **Retrieval:** ChromaDB and Sentence Transformers (`all-MiniLM-L6-v2`)
- **Optional generation:** Google Gemini
- **Local application data:** SQLite by default; PostgreSQL can be selected with `DATABASE_URL`

## Repository layout

```text
backend/
  app/                 FastAPI routes, services, and database models
  data/                Local planner profile data (kept out of Git)
  tests/               Backend tests
  requirements.txt     Python dependencies
  .env.example         Environment variable template
frontend/
  src/                 React pages, components, and API client
  package.json         Frontend scripts and dependencies
  package-lock.json    Reproducible npm dependency lockfile
scripts/               Developer utilities
architecture.md        System design and known limitations
```

## Run locally (Windows PowerShell)

Run these commands from the repository root. Python dependencies are listed under `backend`, which is why `pip install -r requirements.txt` from the root cannot find them.

### 1. Create and install the Python environment

```powershell
if (-not (Test-Path .venv)) { py -3.11 -m venv .venv }
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
```

If Python 3.11 is not registered with the Python launcher, install Python 3.11+ and use `python -m venv .venv` instead of the first command.

### 2. Configure the backend

```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Edit `backend\.env` if you want Gemini-powered answers, quizzes, or AI-assisted summaries. Keep this file private; it is ignored by Git. With `GEMINI_ENABLED=0`, the summary feature uses its local extractive outline. Gemini API features require a key and internet access.

### 3. Start the API

```powershell
Set-Location backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check the API at [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) and open the interactive API reference at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).
For local development, SQLAlchemy creates missing SQLite tables when the API starts; no Supabase project or manual SQL migration is required.

### 4. Start the frontend

In a second PowerShell window, from the repository root:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite development server forwards `/api` requests to the local FastAPI server on port 8000.

### Optional: run the API with Docker Compose

Create `backend/.env` as shown above, then run from the repository root:

```powershell
docker compose up --build
```

This starts the API with a persistent local SQLite/Chroma volume. Start the Vite frontend separately as above. This Compose setup is for local development, not a public multi-user deployment.

### macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
```

Start the API from `backend/` with `../.venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`, then start the frontend in another terminal with `cd frontend && npm ci && npm run dev`.

## Environment variables

`backend/.env.example` is the source of truth for backend configuration. Important settings:

| Variable | Purpose |
| --- | --- |
| `GEMINI_ENABLED` | Set to `1` to enable Gemini calls; set to `0` for local-only summary outlines. |
| `GEMINI_API_KEY` | Gemini key; needed only when Gemini features are enabled. |
| `DATABASE_URL` | SQLAlchemy URL; defaults to local SQLite. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed by the API. |
| `CHROMA_PERSIST_DIRECTORY` | Local Chroma persistence folder. |

Do not commit `.env` files, API keys, local databases, uploaded documents, or `backend/data/student_data.json`. That planner file can contain a learner's scores and study profile; it stays local. Add a suitable synthetic example before publishing a demo if the planner needs sample content in a fresh clone.

## Tests and production build

From the repository root:

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest tests
```

In another terminal:

```powershell
Set-Location frontend
npm run build
npm run lint
```

## GitHub and deployment

The repository includes a GitHub Actions workflow for backend tests and a frontend production build. Before publishing, confirm that `backend/.env` and all local runtime data remain untracked, review the diff, and add a license only if you have chosen one.

The frontend can be hosted as a static Vite build. The API needs a Python 3.11+ runtime and a reachable database/vector store. For a real public deployment, configure `VITE_API_URL` to the API base URL and configure `CORS_ORIGINS` for the exact deployed frontend origin. The local SQLite database and Chroma store need persistent storage; ephemeral server filesystems will lose data on redeploy. Do not expose a Gemini key in frontend variables.

The current application still uses a demo identity in some screens and does not enforce user isolation for document retrieval or all write/delete routes. Do not deploy it for unrelated users until authentication, authorization, storage scoping, rate limits, secret management, and production persistence are implemented and reviewed.

## License

No license has been selected yet. Until one is added, the repository is not explicitly licensed for reuse.
