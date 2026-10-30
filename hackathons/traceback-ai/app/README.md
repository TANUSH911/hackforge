# TraceBackAI

Campus lost and found: React + Vite + Tailwind frontend, FastAPI + SQLite backend, Gemini with pre-seeded demo answers. All data is invented demo data.

## Run locally (2 terminals)

```bash
cd backend && python3.14 -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/uvicorn main:app --port 8000
```
```bash
cd frontend && npm install && cp .env.example .env.local && npm run dev
```

The frontend starts on its in-browser mock. To use the real backend, set `VITE_USE_MOCK=false` in `frontend/.env.local` and restart it.

Open http://localhost:5173. Check the backend at http://localhost:8000/health.

More detail: `backend/README.md` (run, live AI, reset demo data, tests) and `frontend/README.md`.

## Deploy (free)

- **Backend on Render:** New, then Blueprint, pick the repo, Blueprint Path `hackathons/traceback-ai/app/render.yaml`. Add `GEMINI_API_KEY` in the dashboard if you want live AI.
- **Frontend on Vercel:** import the repo, root `hackathons/traceback-ai/app/frontend`, set `VITE_API_URL` to the Render URL and `VITE_USE_MOCK=false`.
- Render's free server sleeps: open `/health` 2 minutes before presenting. Its disk is wiped on restart, and `RESEED=1` seeds it again.
