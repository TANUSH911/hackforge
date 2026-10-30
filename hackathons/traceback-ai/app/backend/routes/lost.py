"""Lost reports and the match alerts students see."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

import logic
from constants import CATEGORIES, LOCATIONS
from core import LOST_SELECT, get_con, lost_report, now, owned_vault_item, read_photo, require, seed, write_tx

router = APIRouter()

MATCH_FIELDS_SQL = """
    SELECT m.id, m.lost_id, m.created_at, f.id AS found_id, f.category, f.title, f.location, f.found_at,
           f.status AS item_status
    FROM matches m JOIN found_items f ON f.id = m.found_id
    WHERE f.status IN ('at_desk', 'awaiting_dropoff')"""


def parse_lost_at(text):
    """Accepts YYYY-MM-DD or full ISO. Empty means now."""
    if not text:
        return now()
    try:
        moment = datetime.fromisoformat(text)
    except ValueError:
        raise HTTPException(400, "Enter the date as YYYY-MM-DD.")
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return seed.iso(moment.astimezone(timezone.utc))


def parse_vault_id(text):
    if not text:
        return None
    if not text.isdigit():
        raise HTTPException(400, "That Vault item is not yours.")
    return int(text)


def check_lost_form(category, description, location):
    if category not in CATEGORIES:
        raise HTTPException(400, "Pick a category.")
    if len(description) < 10:
        raise HTTPException(400, "Describe it in a few more words.")
    if location and location not in LOCATIONS:
        raise HTTPException(400, "Pick a place from the list.")


@router.post("/lost")
def report_lost(category: str = Form("", max_length=30), description: str = Form("", max_length=2000),
                colour: str = Form("", max_length=60), brand: str = Form("", max_length=60),
                location: str = Form("", max_length=60), lost_at: str = Form("", max_length=40),
                vault_item_id: str = Form("", max_length=20), photo: UploadFile | None = File(None),
                user=Depends(require("student")), con=Depends(get_con)):
    category, description, location = category.strip(), description.strip(), location.strip()
    check_lost_form(category, description, location)
    when = parse_lost_at(lost_at.strip())
    vault = owned_vault_item(con, parse_vault_id(vault_item_id.strip()), user["id"])
    data = read_photo(photo)
    with write_tx(con):
        lost_id = con.execute(
            """INSERT INTO lost_reports (user_id, category, description, colour, brand, location, lost_at, photo,
                                         vault_item_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (user["id"], category, description, colour.strip(), brand.strip(), location, when, data,
             vault["id"] if vault else None, now())).lastrowid
    report = con.execute(LOST_SELECT + " WHERE id = ?", (lost_id,)).fetchone()
    return {**lost_report(report), "matches_found": logic.match_lost_report(con, report)}


def match_out(row):
    """No match score or reason: students never see them."""
    return {"id": row["id"], "found_id": row["found_id"], "category": row["category"], "title": row["title"],
            "location": row["location"], "found_at": row["found_at"], "item_status": row["item_status"],
            "created_at": row["created_at"]}


@router.get("/lost/mine")
def my_lost(user=Depends(require("student")), con=Depends(get_con)):
    reports = con.execute(LOST_SELECT + " WHERE user_id = ? ORDER BY created_at DESC, id DESC", (user["id"],)).fetchall()
    return [{**lost_report(report), "photo_url": f"/api/photos/lost/{report['id']}",
             "matches": [match_out(row) for row in
                         con.execute(MATCH_FIELDS_SQL + " AND m.lost_id = ? ORDER BY m.id", (report["id"],)).fetchall()]}
            for report in reports]


@router.post("/lost/{lost_id}/close")
def close_lost(lost_id: int, user=Depends(require("student")), con=Depends(get_con)):
    with write_tx(con):
        changed = con.execute("UPDATE lost_reports SET status = 'closed' WHERE id = ? AND user_id = ?",
                              (lost_id, user["id"])).rowcount
        if not changed:
            raise HTTPException(404, "Report not found.")
    return {"id": lost_id, "status": "closed"}


@router.get("/matches/mine")
def my_matches(user=Depends(require("student")), con=Depends(get_con)):
    rows = con.execute(
        MATCH_FIELDS_SQL + """ AND m.lost_id IN (SELECT id FROM lost_reports WHERE user_id = ? AND status = 'open')
                               ORDER BY m.created_at DESC, m.id DESC""", (user["id"],)).fetchall()
    return [{**match_out(row), "lost_id": row["lost_id"],
             "message": seed.alert_text({"category": row["category"], "status": row["item_status"]})} for row in rows]
