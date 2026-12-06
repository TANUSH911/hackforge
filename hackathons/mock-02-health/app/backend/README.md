# IronPlate API (backend)

FastAPI + SQLite. Every path, field and message follows `brief/contract.md`.

## Run locally
```bash
cd hackathons/mock-02-health/app/backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env          # optional: add GEMINI_API_KEY; without it the demo runs on saved answers + the dish picker
.venv/bin/uvicorn main:app --port 8011
```
- Port 8000 was busy on this Mac, so use 8011 and set the frontend's `VITE_API_URL=http://localhost:8011`.
- The DB is created at `db/app.db` (gitignored) on first start. To start fresh, run `RESEED=1 .venv/bin/uvicorn main:app --port 8011` or `curl -X POST localhost:8011/api/demo/reset`.

## Check it
```bash
.venv/bin/python selfcheck.py          # temp-dir DB, fake Gemini, offline: prints "selfcheck OK"
curl localhost:8011/health             # {"ok":true,"ai":"demo-cache only","cache_rows":3}
curl -F demo_photo=lunch_rice -F meal_type=lunch localhost:8011/api/meals   # 201, iron_mg 2.9, ai_source "cache"
```

## Real Gemini answers for the demo photos (h13)
```bash
GEMINI_API_KEY=... .venv/bin/python db/dump_cache.py   # overwrites db/demo_ai_cache.json only if all 3 photos succeed
.venv/bin/python db/seed.py                             # reseed, then re-run selfcheck.py
```
After the dump, check that `lunch_rice` still gives Rice 1.5 servings (see contract, "AI cache and the honest label").

## AI behaviour (`ai.py`)
- The order is: saved answer (`ai_cache`), then Gemini (15 s timeout, 1 retry, then a 60 s cool-off), then nothing.
- With no answer, the meal is saved with `items: []` and `ai_source: "unavailable"`, and the UI asks the user to pick dishes. Nothing is invented.
- The UI labels a saved answer "Saved demo answer", never "Gemini". The 3 demo answers are hand-written placeholders until the dump runs.

## Deploy (Render)
- Use `../render.yaml`: New → Blueprint, Blueprint path `hackathons/mock-02-health/app/render.yaml`.
- Set `GEMINI_API_KEY` in the dashboard. Optionally set `CORS_ORIGINS` to the Vercel URL (the default is `*`).
- The start command is `uvicorn main:app --host 0.0.0.0 --port $PORT`, and the health check path is `/health`.
