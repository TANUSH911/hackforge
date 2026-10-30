"""Photo bytes. Sent with the Bearer header: the UI fetches them and makes an object URL."""
from fastapi import APIRouter, Depends, HTTPException, Response

from core import STAFF, current_user, get_con, photo_type

router = APIRouter()

NO_PHOTO = "Photo not found."


def serve(photo):
    if not photo:
        raise HTTPException(404, NO_PHOTO)
    return Response(photo, media_type=photo_type(photo) or "application/octet-stream")


def found_photo(con, item_id, user):
    if user["role"] not in STAFF:  # checked first, so students can't even probe which items have photos
        raise HTTPException(403, "Photos of found items are visible to staff only.")
    row = con.execute("SELECT photo FROM found_items WHERE id = ?", (item_id,)).fetchone()
    return serve(row["photo"] if row else None)


def owned_photo(con, table, record_id, user):
    # `table` comes from the fixed dict in get_photo, never from the URL.
    row = con.execute(f"SELECT user_id, photo FROM {table} WHERE id = ?", (record_id,)).fetchone()
    if not row:
        raise HTTPException(404, NO_PHOTO)
    reviewing = user["role"] in STAFF and con.execute(
        "SELECT 1 FROM claims WHERE user_id = ?", (row["user_id"],)).fetchone()
    if row["user_id"] != user["id"] and not reviewing:
        raise HTTPException(403, "Not your photo.")
    return serve(row["photo"])


OWNED_TABLES = {"lost": "lost_reports", "vault": "vault_items"}


@router.get("/photos/{kind}/{record_id}")
def get_photo(kind: str, record_id: int, user=Depends(current_user), con=Depends(get_con)):
    if kind == "found":
        return found_photo(con, record_id, user)
    if kind in OWNED_TABLES:
        return owned_photo(con, OWNED_TABLES[kind], record_id, user)
    raise HTTPException(404, NO_PHOTO)
