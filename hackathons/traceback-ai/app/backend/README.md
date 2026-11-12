# TraceBackAI backend

FastAPI + SQLite. The API contract is `../../brief/contract.md`. All data here is invented demo data.

## Run

From `app/backend/`:

```bash
python3.14 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --port 8000
```

Check it: `curl http://localhost:8000/health` should print `{"ok":true}`.
Port busy? Use another one, e.g. `--port 8011`, and set the frontend's `VITE_API_URL` to match.

The database (`db/app.db`) is created and seeded on the first start.

## Live AI (optional)

The scripted demo works with no key. For live answers from Gemini (free) or Claude (paid per use):

```bash
cp .env.example .env     # then put your free key from aistudio.google.com in GEMINI_API_KEY,
                         # or a Claude key from console.anthropic.com in ANTHROPIC_API_KEY (Claude wins if both are set)
```

`main.py` loads `.env` on start. Never commit it. To check that the key and model work:

```bash
set -a; source .env; set +a
.venv/bin/python -c 'import ai; print(ai._gemini("Reply JSON only: {\"ok\": true}", [], []))'
```

`{'ok': True}` means it works. `None` means it failed; the warning above it shows the error type.

## Reset the demo data

Either of these drops the database and seeds it again. Everyone has to log in again afterwards.

```bash
.venv/bin/python db/seed.py                       # while the server is running or not
RESEED=1 .venv/bin/uvicorn main:app --port 8000   # on every start (Render does this)
```

If you set `DB_PATH` in `.env`, also pass it to the first command: `DB_PATH=... .venv/bin/python db/seed.py`.

## Test

```bash
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests
.venv/bin/python db/check_seed.py
```

Both use a temp database and no API key.

## Where things are

| File | What it does |
|---|---|
| `main.py` | Loads `.env`, CORS, seed on start, error shapes, routers |
| `core.py` | DB connection, login check (`require`), JSON shapes, upload check, `notify`, `add_event` |
| `logic.py` | Expiry, matching, questions, scoring, serial match, ID-card routing |
| `routes/` | One file per area of the contract |
| `ai.py` | The only place that calls the AI: cache, then Claude or Gemini, then `(None, None)` |
| `prompts.py` | Every AI prompt, input builder and answer check |

## How the database stays unlocked

SQLite allows one writer at a time. So every AI call runs first, with no transaction open, and only then does `write_tx` take the lock for a few milliseconds. Other requests wait up to 10 s for that lock rather than failing.

## Deploy (Render)

`../render.yaml` has the settings. In Render: New, then Blueprint, pick this repo, and set the Blueprint Path to `hackathons/traceback-ai/app/render.yaml`. Add `GEMINI_API_KEY` in the dashboard if you want live AI. The start command is `uvicorn main:app --host 0.0.0.0 --port $PORT`.
