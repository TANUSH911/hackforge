"""API server. Run: .venv/bin/uvicorn main:app --port 8000   (see README.md)
This file only wires things up: .env, CORS, seed on start, error shapes, routers."""
import os
from pathlib import Path

HERE = Path(__file__).parent


def load_env_file(path):
    """Read KEY=value lines into the environment. Real environment variables win."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("'\""))


# Must run before the imports below: seed.py reads DB_PATH as soon as it is imported.
load_env_file(HERE / ".env")

from fastapi import FastAPI, Request  # noqa: E402
from fastapi.exceptions import RequestValidationError  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402

from core import seed  # noqa: E402
from routes import admin, auth, claims, found, lost, messages, notifications, photos, vault_qr  # noqa: E402

if not seed.DB.exists() or os.environ.get("RESEED") == "1":
    seed.main()

app = FastAPI(title="TraceBackAI")
app.add_middleware(CORSMiddleware, allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
                   allow_methods=["*"], allow_headers=["*"])
api = FastAPI(title="TraceBackAI API")  # mounted at /api


@app.get("/health")
@api.get("/health")
def health():
    return {"ok": True}


@api.exception_handler(RequestValidationError)
def invalid_request(_request: Request, error: RequestValidationError):
    """FastAPI's default is a 422 with a list, but the UI shows `detail` as text and the contract says 400."""
    first = error.errors()[0]
    if first["type"] == "json_invalid":
        return JSONResponse({"detail": "The request body isn't valid JSON."}, status_code=400)
    field = str(first["loc"][-1]).replace("_", " ")
    return JSONResponse({"detail": f"Please check {field}: {first['msg']}."}, status_code=400)


@api.exception_handler(OverflowError)
def number_too_big(_request: Request, _error: OverflowError):
    # SQLite integers stop at 2^63, so an id above that can't match any row.
    return JSONResponse({"detail": "Not found."}, status_code=404)


@api.exception_handler(Exception)
def unexpected_error(_request: Request, _error: Exception):
    # The server log still gets the traceback; the client must never see it.
    return JSONResponse({"detail": "Something went wrong on our side. Please try again."}, status_code=500)


for module in (auth, found, claims, lost, vault_qr, messages, notifications, photos, admin):
    api.include_router(module.router)

app.mount("/api", api)
