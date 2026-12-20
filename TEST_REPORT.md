# Vidyora manual test report

Date: 2026-12-14
Environment: local Windows development setup; `npm run dev` launched Vite and Uvicorn.

## Coverage and limitation

Attempted to open `http://127.0.0.1:5173` and `http://localhost:5173` in the available browser surface. Both failed with `ERR_CONNECTION_TIMED_OUT`. The local shell also timed out when requesting Vite and the API health endpoint (`http://127.0.0.1:8000/health`). Chrome was not available in the computer-use browser inventory; only the isolated in-app browser was available. The backend startup log reported Uvicorn listening on port 8000 and the Vite startup log reported ready on port 5173, but this environment could not connect to either process. As a result, page interactions and live API workflows could not be verified as a test user.

Static user-flow review covered Dashboard, Ingest, Study, Summaries, Quiz, Planner, and Progress, plus API routes for ingestion, asking questions, quiz generation/submission, planner data, progress, and summaries.

## Findings fixed

1. **Quiz history could be lost on a fresh local database.** Quiz submission only recorded results if the submitted username already existed in the users table. Added on-demand demo user creation before recording quiz results in `backend/app/api/quiz.py`.
2. **Progress assumed every quiz had five questions.** Totals and score percentages were inaccurate for quizzes with a different question count. Progress now derives totals from each saved quiz's items in `frontend/src/pages/Progress.jsx`.
3. **Planner showed a misleading “Delete Report” action.** It called a stub endpoint that always returned success without deleting quiz data. Removed the no-op action; actual quiz history deletion remains on Progress.

## Verification

- `npm run build` — passed.
- `npm run lint` — passed.
- Browser and HTTP smoke tests — blocked by local port connection timeouts in the available environment.
- Backend tests were not run.

## Remaining known limitation

Live behavior still needs a browser/API smoke test in an environment that can connect to the locally running Vite and Uvicorn servers.
