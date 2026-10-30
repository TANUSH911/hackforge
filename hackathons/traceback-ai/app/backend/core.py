"""Shared helpers: database connection, current user, JSON shapes, uploads, notifications, events."""
import json, sqlite3, sys
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import Depends, Header, HTTPException

sys.path.insert(0, str(Path(__file__).parent / "db"))
import seed  # noqa: E402

from constants import HIGH_VALUE  # noqa: E402

STAFF = ("guard", "admin")
SESSION_DAYS = 30
MAX_PHOTO_BYTES = 2 * 1024 * 1024
PHOTO_ERROR = "Photos must be JPEG, PNG or WEBP, up to 2 MB."

# Named columns instead of *, so list endpoints don't load every photo BLOB into memory.
FOUND_SELECT = """
    SELECT f.id, f.finder_id, f.category, f.title, f.colour, f.brand, f.serial, f.hidden_details, f.visible_marks,
           f.questions_json, f.location, f.found_at, f.status, f.is_id_card, f.usn, f.returned_at, f.created_at,
           f.photo IS NOT NULL AS has_photo, u.name AS finder_name, u.role AS finder_role,
           (SELECT COUNT(*) FROM claims c WHERE c.item_id = f.id AND c.status = 'pending') AS pending_claims
    FROM found_items f JOIN users u ON u.id = f.finder_id"""
VAULT_SELECT = """
    SELECT id, user_id, name, category, serial, marks, photo IS NOT NULL AS has_photo, qr_token, created_at
    FROM vault_items"""
LOST_SELECT = """
    SELECT id, user_id, category, description, colour, brand, location, lost_at, status, vault_item_id,
           photo IS NOT NULL AS has_photo, created_at
    FROM lost_reports"""


# ---------- database ----------
def db():
    # check_same_thread=False: FastAPI may run a request's dependency and its route on different
    # pool threads. Each connection still serves only one request at a time.
    con = sqlite3.connect(seed.DB, timeout=10, check_same_thread=False)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    return con


def get_con():
    con = db()
    try:
        yield con
    finally:
        con.close()


@contextmanager
def write_tx(con):
    """One short write transaction. Never call the AI inside it: other requests would wait on the lock."""
    con.execute("BEGIN IMMEDIATE")
    try:
        yield
        con.commit()
    except BaseException:
        con.rollback()
        raise


# ---------- time ----------
def now():
    return seed.iso(datetime.now(timezone.utc))


def days_ago(days):
    return seed.iso(datetime.now(timezone.utc) - timedelta(days=days))


def days_since(iso_time):
    return (datetime.now(timezone.utc) - datetime.fromisoformat(iso_time)).days


# ---------- current user ----------
def bearer_token(authorization):
    if authorization and authorization.startswith("Bearer "):
        return authorization[len("Bearer "):].strip()
    return ""


def current_user(authorization: str | None = Header(None), con=Depends(get_con)):
    # shortcut: tokens are stored unhashed, so a stolen DB file exposes live sessions; hash them on real hosting.
    row = con.execute(
        """SELECT u.*, s.created_at AS session_created FROM sessions s JOIN users u ON u.id = s.user_id
           WHERE s.token = ? AND u.active = 1""", (bearer_token(authorization),)).fetchone()
    if not row or row["session_created"] < days_ago(SESSION_DAYS):
        raise HTTPException(401, "Please log in again.")
    return row


def require(*roles):
    """Use as: user=Depends(require("student")) or require(*STAFF)."""
    def check(user=Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(403, "You don't have access to this.")
        return user
    return check


# ---------- lookups ----------
def get_found(con, item_id):
    row = con.execute(FOUND_SELECT + " WHERE f.id = ?", (item_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Item not found.")
    return row


def get_claim(con, claim_id):
    row = con.execute("SELECT * FROM claims WHERE id = ?", (claim_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Claim not found.")
    return row


def get_user(con, user_id):
    row = con.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        raise HTTPException(404, "User not found.")
    return row


def owned_vault_item(con, vault_item_id, user_id):
    """Return the student's Vault item, or None when no id was given. A wrong id is a 400 (contract)."""
    if vault_item_id is None:
        return None
    row = con.execute(VAULT_SELECT + " WHERE id = ? AND user_id = ?", (vault_item_id, user_id)).fetchone()
    if not row:
        raise HTTPException(400, "That Vault item is not yours.")
    return row


# ---------- JSON shapes from brief/contract.md ----------
def pub_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"], "usn": row["usn"], "role": row["role"],
            "flagged": bool(row["flagged"]), "rejected_claims": row["rejected_claims"], "active": bool(row["active"]),
            "created_at": row["created_at"]}


def teaser(row):
    """The only found-item shape a student ever receives."""
    return {"id": row["id"], "category": row["category"], "title": row["title"], "location": row["location"],
            "found_at": row["found_at"]}


def claim_item(row):
    return {**teaser(row), "status": row["status"]}


def found_full(row):
    """Staff only."""
    return {**teaser(row), "colour": row["colour"], "brand": row["brand"], "serial": row["serial"],
            "hidden_details": row["hidden_details"], "visible_marks": row["visible_marks"], "status": row["status"],
            "is_id_card": bool(row["is_id_card"]), "usn": row["usn"],
            "finder": {"id": row["finder_id"], "name": row["finder_name"], "role": row["finder_role"]},
            "has_photo": bool(row["has_photo"]), "photo_url": f"/api/photos/found/{row['id']}",
            "days_at_desk": days_since(row["found_at"]), "pending_claims": row["pending_claims"],
            "returned_at": row["returned_at"], "created_at": row["created_at"]}


def found_with_questions(row):
    """Staff only: the questions include `expected`."""
    return {**found_full(row), "questions": json.loads(row["questions_json"])}


def vault_item(row):
    """Owner, or staff reviewing the owner's claim."""
    return {"id": row["id"], "name": row["name"], "category": row["category"], "serial": row["serial"],
            "marks": row["marks"], "has_photo": bool(row["has_photo"]), "photo_url": f"/api/photos/vault/{row['id']}",
            "qr_token": row["qr_token"], "created_at": row["created_at"]}


def lost_report(row):
    return {"id": row["id"], "user_id": row["user_id"], "category": row["category"], "description": row["description"],
            "colour": row["colour"], "brand": row["brand"], "location": row["location"], "lost_at": row["lost_at"],
            "status": row["status"], "vault_item_id": row["vault_item_id"], "has_photo": bool(row["has_photo"]),
            "created_at": row["created_at"]}


def message_out(row):
    return {"id": row["id"], "from_owner": bool(row["from_owner"]), "body": row["body"], "created_at": row["created_at"]}


def thread_messages(con, thread_id):
    rows = con.execute("SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at, id", (thread_id,)).fetchall()
    return [message_out(row) for row in rows]


def is_high_value(category):
    return category in HIGH_VALUE


# ---------- uploads ----------
def photo_type(data):
    """Detect the image type from its first bytes, because the browser's Content-Type can't be trusted."""
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def read_photo(upload):
    """Return the uploaded bytes unchanged (re-encoding would miss the AI cache), or None if there is no file."""
    if upload is None:
        return None
    # shortcut: the framework has already spooled the whole upload to disk before this check; add a body limit at the proxy on real hosting.
    data = upload.file.read(MAX_PHOTO_BYTES + 1)
    if not data:
        return None
    if len(data) > MAX_PHOTO_BYTES or not photo_type(data):
        raise HTTPException(400, PHOTO_ERROR)
    return data


# ---------- writes used by many routes (call inside write_tx) ----------
def notify(con, user_id, text, link=None):
    con.execute("INSERT INTO notifications (user_id, text, link, created_at) VALUES (?,?,?,?)",
                (user_id, text, link, now()))


def notify_role(con, roles, text, link=None):
    marks = ",".join("?" * len(roles))
    for row in con.execute(f"SELECT id FROM users WHERE active = 1 AND role IN ({marks})", roles).fetchall():
        notify(con, row["id"], text, link)


def add_event(con, item_id, actor_id, action, note):
    con.execute("INSERT INTO events (item_id, actor_id, action, note, created_at) VALUES (?,?,?,?,?)",
                (item_id, actor_id, action, note, now()))
