# RootAura

From raw logs to root-cause intelligence. RootAura is a small incident log analyzer with deterministic preprocessing and optional Gemini analysis through a FastAPI backend.

## Run locally

1. Install Python 3.10+ and Node.js 18+.
2. In `backend`, create and activate a virtual environment, then run `pip install -r requirements.txt`.
3. Copy `backend/.env.example` to `backend/.env`; set `GEMINI_API_KEY` for model analysis. The app runs without a key and labels its local heuristic output as `LOCAL FALLBACK`.
4. Start the API from `backend`: `uvicorn app.main:app --reload`.
5. In `frontend`, run `npm install` then `npm run dev`. Set `VITE_API_URL` if the API is not at `http://localhost:8000`.
6. Run backend tests from `backend`: `python -m pytest` (or set `PYTHONPATH=.` on shells that do not add the working directory during test collection).

Files up to 2 MB are accepted as UTF-8 `.log`/`.txt`. The API keeps request data in memory and does not persist logs. The UI shows grouped patterns, chronology, evidence, estimated token savings, and hypotheses. Confidence is qualitative, not calibrated.

## Configuration

Backend environment variables: `GEMINI_API_KEY` (optional), `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`), `CORS_ORIGINS` (comma-separated exact frontend origins), and `MAX_LOG_BYTES` (default 2,000,000). Frontend `VITE_API_URL` is a public API base URL, never a secret.

## Samples

`backend/sample_logs/db_pool.log` plants connection pool exhaustion; `slow_query.log` plants rising database query latency; `retry_storm.log` plants repeated upstream errors and zero-backoff retries. They are synthetic examples, not model evaluation claims.

## Deployment

Render backend configuration is in `backend/render.yaml`. Create a Render web service from that blueprint, set `GEMINI_API_KEY` and `CORS_ORIGINS` in its secret/environment settings, and use the deployed API origin in the frontend. Deploy `frontend` to Vercel with `VITE_API_URL` set to the Render API URL. Set the production frontend origin exactly in backend `CORS_ORIGINS`. Deployment has not been performed or verified.

## Project map

- `backend/app/services/log_analyzer.py`: timestamp/severity parsing, normalization, grouping, evidence and token estimate.
- `backend/app/services/llm.py`: Gemini request, Pydantic validation and explicit local fallback.
- `backend/app/main.py`: bounded FastAPI paste/upload endpoints and CORS.
- `frontend/src/App.jsx`: responsive single-page incident workbench.
- `ENGINEERING_DECISIONS.md`, `CODE_WALKTHROUGH.md`, `SECURITY.md`: evaluation and operational notes.

See [ENGINEERING_DECISIONS.md](ENGINEERING_DECISIONS.md), [CODE_WALKTHROUGH.md](CODE_WALKTHROUGH.md), and [SECURITY.md](SECURITY.md).
