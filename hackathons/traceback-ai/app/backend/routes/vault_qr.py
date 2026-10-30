"""The student's Vault, and the public QR sticker pages (no login)."""
import secrets, threading, time
from collections import defaultdict

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel

from constants import CATEGORIES, DESK
from core import VAULT_SELECT, get_con, notify, now, read_photo, require, thread_messages, vault_item, write_tx

router = APIRouter()

RATE_LIMIT = 5
RATE_WINDOW_SECONDS = 3600
NOTIFY_PREVIEW_CHARS = 60

# shortcut: counts live in this process's memory, so they reset on restart and aren't shared between workers; move them to the DB if you ever run several.
_recent_requests = defaultdict(list)
_rate_lock = threading.Lock()


class MessageIn(BaseModel):
    body: str = ""
    secret: str | None = None


def is_rate_limited(key):
    """Count this request and return True if `key` has used up the hour's allowance."""
    cutoff = time.time() - RATE_WINDOW_SECONDS
    with _rate_lock:
        recent = [moment for moment in _recent_requests[key] if moment > cutoff]
        limited = len(recent) >= RATE_LIMIT
        _recent_requests[key] = recent if limited else recent + [time.time()]
    return limited


def client_ip(request):
    # shortcut: trusts X-Forwarded-For, which is only safe behind a proxy like Render's (it appends the real IP last); run locally, a client can fake it.
    forwarded = request.headers.getlist("x-forwarded-for")
    if forwarded:
        return forwarded[-1].split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def get_sticker(con, token):
    row = con.execute(VAULT_SELECT + " WHERE qr_token = ?", (token,)).fetchone()
    if not row:
        raise HTTPException(404, "This sticker isn't registered.")
    return row


def get_thread(con, vault_item_id, secret):
    row = con.execute("SELECT * FROM threads WHERE vault_item_id = ? AND finder_secret = ?",
                      (vault_item_id, secret)).fetchone()
    if not row:
        raise HTTPException(404, "This conversation link is not valid.")
    return row


# ---------- Vault ----------
@router.get("/vault")
def my_vault(user=Depends(require("student")), con=Depends(get_con)):
    rows = con.execute(VAULT_SELECT + " WHERE user_id = ? ORDER BY id", (user["id"],)).fetchall()
    return [vault_item(row) for row in rows]


@router.post("/vault")
def add_vault(name: str = Form("", max_length=120), category: str = Form("", max_length=30),
              serial: str = Form("", max_length=60), marks: str = Form("", max_length=1000),
              photo: UploadFile | None = File(None), user=Depends(require("student")), con=Depends(get_con)):
    if not name.strip():
        raise HTTPException(400, "Give the item a name.")
    if category.strip() not in CATEGORIES:
        raise HTTPException(400, "Pick a category.")
    data = read_photo(photo)
    with write_tx(con):
        vault_id = con.execute(
            """INSERT INTO vault_items (user_id, name, category, serial, marks, photo, qr_token, created_at)
               VALUES (?,?,?,?,?,?,?,?)""",
            (user["id"], name.strip(), category.strip(), serial.strip(), marks.strip(), data,
             secrets.token_urlsafe(9), now())).lastrowid  # 9 random bytes = 12 URL-safe characters
    return vault_item(con.execute(VAULT_SELECT + " WHERE id = ?", (vault_id,)).fetchone())


@router.delete("/vault/{vault_id}")
def delete_vault(vault_id: int, user=Depends(require("student")), con=Depends(get_con)):
    with write_tx(con):
        # The schema's ON DELETE rules unlink claims and lost reports and remove the threads and messages.
        deleted = con.execute("DELETE FROM vault_items WHERE id = ? AND user_id = ?", (vault_id, user["id"])).rowcount
        if not deleted:
            raise HTTPException(404, "Vault item not found.")
    return {"ok": True}


# ---------- QR sticker (public) ----------
@router.get("/q/{token}")
def qr_page(token: str, con=Depends(get_con)):
    return {"category": get_sticker(con, token)["category"]}  # never the owner's name or the item's name


def notification_preview(body):
    if len(body) <= NOTIFY_PREVIEW_CHARS:
        return body
    return body[:NOTIFY_PREVIEW_CHARS] + "…"


@router.post("/q/{token}/message")
def qr_message(token: str, payload: MessageIn, request: Request, con=Depends(get_con)):
    sticker = get_sticker(con, token)
    body = payload.body.strip()
    if not 2 <= len(body) <= 1000:
        raise HTTPException(400, "Write a short message (up to 1000 characters).")
    if is_rate_limited(f"message:{client_ip(request)}"):
        raise HTTPException(429, "Too many messages. Please try again in an hour.")
    with write_tx(con):
        if payload.secret:
            thread_id, secret = get_thread(con, sticker["id"], payload.secret)["id"], payload.secret
        else:
            secret = secrets.token_urlsafe(9)
            thread_id = con.execute("INSERT INTO threads (vault_item_id, finder_secret, created_at) VALUES (?,?,?)",
                                    (sticker["id"], secret, now())).lastrowid
        con.execute("INSERT INTO messages (thread_id, from_owner, body, created_at) VALUES (?,0,?,?)",
                    (thread_id, body, now()))
        notify(con, sticker["user_id"], f'New message about your {sticker["name"]}: "{notification_preview(body)}"',
               f"/messages/{thread_id}")
    return {"secret": secret}


@router.post("/q/{token}/dropping")
def qr_dropping(token: str, request: Request, con=Depends(get_con)):
    sticker = get_sticker(con, token)
    # Public and it notifies a student, so it needs the same protection against spam as messages.
    if is_rate_limited(f"dropping:{client_ip(request)}"):
        raise HTTPException(429, "Too many messages. Please try again in an hour.")
    with write_tx(con):
        notify(con, sticker["user_id"], f"Someone found your {sticker['name']} and is dropping it at the {DESK}.", "/vault")
    return {"ok": True}


@router.get("/q/{token}/t/{secret}")
def qr_thread(token: str, secret: str, con=Depends(get_con)):
    sticker = get_sticker(con, token)
    thread = get_thread(con, sticker["id"], secret)
    return {"category": sticker["category"], "messages": thread_messages(con, thread["id"])}
