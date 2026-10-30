"""Notifications. The UI polls this every 10 seconds, so it only reads unless asked to mark as read."""
from fastapi import APIRouter, Depends

from core import current_user, get_con, write_tx

router = APIRouter()


@router.get("/notifications")
def my_notifications(user=Depends(current_user), con=Depends(get_con)):
    rows = con.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50",
                       (user["id"],)).fetchall()
    return [{"id": row["id"], "text": row["text"], "link": row["link"], "read": bool(row["read"]),
             "created_at": row["created_at"]} for row in rows]


@router.post("/notifications/read")
def mark_read(user=Depends(current_user), con=Depends(get_con)):
    with write_tx(con):
        con.execute("UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0", (user["id"],))
    return {"ok": True}
