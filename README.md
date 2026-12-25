# Vidyora

**A study workspace for turning your notes into questions, practice, and progress.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111111)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

[GitHub repository](https://github.com/pratyushm206/Vidyora) · [Features](#features) · [Getting started](#getting-started) · [Deployment](#deployment)

> **Live demo** — A public deployment URL has not been added yet. Follow the repository for updates.

## Overview

Vidyora brings study materials into a single workspace. Add notes or text-based PDFs, explore concepts through questions, generate practice quizzes, and review your learning progress.

## Features

| Feature | What you can do |
| --- | --- |
| Study library | Add text and PDFs and browse your materials. |
| Study chat | Ask questions using relevant passages from your notes. |
| Practice quizzes | Generate topic quizzes and review your results. |
| Progress | Track quiz history and learning activity. |
| Summaries | Create structured outlines from selectable PDF text. |
| Planner | Explore a study planner using sample profile data. |

Google Gemini can provide generated explanations and outlines when enabled. Local text extraction for summaries also works without Gemini. Scanned pages and unreliable text layers are processed with local OCR during upload and summarization. OCR can take longer and may misread diagrams or unusual fonts. Summaries show page previews and warnings when text cannot be recovered. OCR processes up to 30 pages per PDF request.

## Technology

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| API | Python, FastAPI |
| Retrieval | ChromaDB, Sentence Transformers |
| Data | SQLAlchemy, SQLite or PostgreSQL |
| Generation | Optional Google Gemini integration |

## Getting started

### Requirements

- Python 3.11 or newer
- Node.js 18 or newer, with npm

### Install on Windows

From the repository root in PowerShell

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm ci --prefix frontend
```

### Install on macOS or Linux

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm ci --prefix frontend
```

### Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The launcher prints the API address and selects a nearby port if 8000 is in use. Press Ctrl+C to stop both services.

For optional Gemini features, use the settings in [backend/.env.example](backend/.env.example). Keep API keys in the backend environment. The first embedding-model download may take additional time and disk space.

## Project structure

```text
backend/
  app/                 FastAPI routes, services and database models
  tests/               Backend tests
  requirements.txt     Python dependencies
frontend/
  src/                 React pages and components
  package.json         Frontend scripts and dependencies
scripts/               Local development launcher
architecture.md        Architecture and current limitations
```

## Build and test

Build the frontend

```bash
npm run build --prefix frontend
npm run lint --prefix frontend
```

Run backend tests on Windows

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest tests
```

On macOS or Linux, use `../.venv/bin/python -m pytest tests` from `backend/`.

## Deployment

The frontend production build is generated in `frontend/dist`. The API runs on Python 3.11+ and needs persistent storage for application data and Chroma. Docker Compose currently starts the API for local development.

For a hosted deployment, configure the frontend API address and backend environment for your chosen host. See [architecture.md](architecture.md) for current limitations. Public multi-user deployment requires further work on identity, data isolation, and persistent storage.

## Project status

Vidyora is under active development. Local setup is the current starting point for exploring the application.

## License

No license has been selected yet.
