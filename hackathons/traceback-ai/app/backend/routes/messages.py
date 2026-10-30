"""The owner's side of anonymous QR-finder conversations."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from core import get_con, message_out, now, require, thread_messages, write_tx

router = APIRouter()


class ReplyIn(BaseModel):
    body: str = ""


def vault_summary(row):
    return {"id": row["vault_id"], "name": row["name"], "category": row["category"]}


def thread_summary(con, thread):
    messages = con.execute("SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at, id", (thread["id"],)).fetchall()
    last = messages[-1] if messages else None
    return {"id": thread["id"], "vault_item": vault_summary(thread),
            "last_message": {"body": last["body"], "from_owner": bool(last["from_owner"]),
                             "created_at": last["created_at"]} if last else None,
            "message_count": len(messages), "created_at": thread["created_at"]}


def last_activity(summary):
    return (summary["last_message"] or summary)["created_at"]


def owned_thread(con, thread_id, user_id):
    row = con.execute(
        """SELECT t.id, t.created_at, v.id AS vault_id, v.name, v.category
           FROM threads t JOIN vault_items v ON v.id = t.vault_item_id WHERE t.id = ? AND v.user_id = ?""",
        (thread_id, user_id)).fetchone()
    if not row:
        raise HTTPException(404, "Conversation not found.")
    return row


@router.get("/threads")
def my_threads(user=Depends(require("student")), con=Depends(get_con)):
    rows = con.execute(
        """SELECT t.id, t.created_at, v.id AS vault_id, v.name, v.category
           FROM threads t JOIN vault_items v ON v.id = t.vault_item_id WHERE v.user_id = ?""", (user["id"],)).fetchall()
    return sorted((thread_summary(con, row) for row in rows), key=last_activity, reverse=True)


@router.get("/threads/{thread_id}")
def my_thread(thread_id: int, user=Depends(require("student")), con=Depends(get_con)):
    thread = owned_thread(con, thread_id, user["id"])
    return {"id": thread["id"], "vault_item": vault_summary(thread), "messages": thread_messages(con, thread_id)}


@router.post("/threads/{thread_id}/reply")
def reply(thread_id: int, payload: ReplyIn, user=Depends(require("student")), con=Depends(get_con)):
    owned_thread(con, thread_id, user["id"])
    body = payload.body.strip()
    if not 1 <= len(body) <= 1000:
        raise HTTPException(400, "Write a message (up to 1000 characters).")
    with write_tx(con):
        message_id = con.execute("INSERT INTO messages (thread_id, from_owner, body, created_at) VALUES (?,1,?,?)",
                                 (thread_id, body, now())).lastrowid
    return message_out(con.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone())
