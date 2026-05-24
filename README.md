# Local Quiz Agent

Local-only quiz app for certification study. The first implementation focuses on manual four-choice questions, scoring, SQLite answer history, and a swappable AI provider boundary with a dummy provider.

## Stack

- Backend: FastAPI, SQLModel, SQLite
- Frontend: Vite, React, TypeScript
- Local development only

## Run Backend

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
cd backend
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`. SQLite defaults to `backend/quiz.db` when the backend is started from the `backend` directory.

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

## API Shape

- `POST /api/certifications`
- `GET /api/certifications`
- `POST /api/topics`
- `GET /api/topics`
- `POST /api/questions`
- `GET /api/questions`
- `PATCH /api/questions/{question_id}/status`
- `POST /api/questions/{question_id}/answer`
- `GET /api/answer-history`
- `POST /api/ai/dummy/questions`
- `POST /api/ai/dummy/explanation-chat`

Generated questions are saved as `draft`. Questions are validated before saving:

- exactly 4 choices
- exactly 1 correct choice
- non-empty stem
- non-empty explanation

## AI Provider Boundary

AI integrations live under `backend/app/services/ai`. `QuizAIProvider` is the app-facing interface, and `DummyQuizAIProvider` is the first implementation. Codex App Server is intentionally not referenced by UI components or core quiz routes.
