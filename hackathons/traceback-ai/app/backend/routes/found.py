"""Feed, found items, the demo photo, drop-off and disposal."""
import json
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

import ai, logic, prompts
from constants import CATEGORIES, DESK, LOCATIONS
from core import (FOUND_SELECT, STAFF, add_event, current_user, found_full, found_with_questions, get_con, get_found,
                  notify, now, read_photo, require, seed, teaser, write_tx)
from routes.auth import USN_PATTERN

router = APIRouter()

DEMO_PHONE_PATH = Path(__file__).parent.parent / "db" / "demo" / "phone.png"
MIN_HIDDEN_DETAILS = 5


class DisposeIn(BaseModel):
    action: str = ""


def public_title(category, typed):
    """Students see this title, so it's the category label. Typed text would leak colour or brand; only "other" needs it."""
    return (category == "other" and typed.strip()) or CATEGORIES[category]


@router.get("/feed")
def feed(category: str = "", location: str = "", _user=Depends(current_user), con=Depends(get_con)):
    logic.sweep_expiry(con)
    sql = FOUND_SELECT + " WHERE f.status = 'at_desk' AND f.is_id_card = 0"
    params = []
    if category:
        sql += " AND f.category = ?"
        params.append(category)
    if location:
        sql += " AND f.location = ?"
        params.append(location)
    return [teaser(row) for row in con.execute(sql + " ORDER BY f.found_at DESC, f.id DESC", params).fetchall()]


@router.get("/demo/phone.png")
def demo_phone():
    return FileResponse(DEMO_PHONE_PATH, media_type="image/png")


def extract_usn(con, photo):
    out, source = ai.ask_json(con, "ocr_usn", prompts.OCR_USN_PROMPT, prompts.valid_ocr_usn,
                              texts=prompts.ocr_usn_texts(), images=[photo])
    if not out:
        return {"usn": None, "ai_source": "unavailable"}
    usn = (out["usn"] or "").strip().upper()
    return {"usn": usn if USN_PATTERN.match(usn) else None, "ai_source": source}


def extract_item(con, photo):
    out, source = ai.ask_json(con, "extract", prompts.EXTRACT_PROMPT, prompts.valid_extract,
                              texts=prompts.extract_texts(), images=[photo])
    fields = ("category", "title", "colour", "brand", "visible_marks")
    if not out:
        return {**dict.fromkeys(fields), "ai_source": "unavailable"}
    return {**{field: out[field] for field in fields}, "ai_source": source}


@router.post("/found/extract")
def extract(photo: UploadFile | None = File(None), mode: str = Form("item", max_length=10),
            _user=Depends(current_user), con=Depends(get_con)):
    # shortcut: no per-user limit on AI calls, so a logged-in user could burn the free quota; add one if that happens.
    data = read_photo(photo)
    if not data:
        raise HTTPException(400, "Add a photo first.")
    if mode not in ("item", "usn"):
        raise HTTPException(400, "Mode must be item or usn.")
    return extract_usn(con, data) if mode == "usn" else extract_item(con, data)


def check_found_form(category, location, hidden_details, usn):
    if category not in CATEGORIES:
        raise HTTPException(400, "Pick a category.")
    if location not in LOCATIONS:
        raise HTTPException(400, "Pick where it was found.")
    is_id_card = category == "id_card"
    if not is_id_card and len(hidden_details) < MIN_HIDDEN_DETAILS:
        raise HTTPException(400, "Add hidden details only the owner would know.")
    if is_id_card and usn and not USN_PATTERN.match(usn):
        raise HTTPException(400, "That USN does not look right, e.g. 1BM23CS024.")


def insert_found(con, finder_id, fields, questions, status, photo):
    moment = now()
    return con.execute(
        """INSERT INTO found_items (finder_id, category, title, colour, brand, serial, hidden_details, visible_marks,
                                    questions_json, photo, location, found_at, status, is_id_card, usn, created_at)
           VALUES (:finder_id, :category, :title, :colour, :brand, :serial, :hidden_details, :visible_marks,
                   :questions_json, :photo, :location, :found_at, :status, :is_id_card, :usn, :created_at)""",
        {**fields, "finder_id": finder_id, "questions_json": json.dumps(questions), "photo": photo, "found_at": moment,
         "status": status, "created_at": moment}).lastrowid


@router.post("/found")
def log_found(category: str = Form("", max_length=30), location: str = Form("", max_length=60),
              title: str = Form("", max_length=120), colour: str = Form("", max_length=60),
              brand: str = Form("", max_length=60), serial: str = Form("", max_length=60),
              hidden_details: str = Form("", max_length=2000), visible_marks: str = Form("", max_length=1000),
              usn: str = Form("", max_length=20), photo: UploadFile | None = File(None),
              user=Depends(current_user), con=Depends(get_con)):
    # Trim before saving: the AI cache keys are built from the saved text.
    category, location, hidden_details, usn = category.strip(), location.strip(), hidden_details.strip(), usn.strip()
    check_found_form(category, location, hidden_details, usn)
    is_id_card = category == "id_card"
    is_staff = user["role"] in STAFF
    fields = {"category": category, "location": location, "title": public_title(category, title),
              "colour": colour.strip(), "brand": brand.strip(), "serial": serial.strip(),
              "hidden_details": hidden_details, "visible_marks": visible_marks.strip(),
              "is_id_card": int(is_id_card), "usn": (usn.upper() or None) if is_id_card else None}
    data = read_photo(photo)
    questions = [] if is_id_card else logic.make_questions(con, hidden_details)

    with write_tx(con):
        item_id = insert_found(con, user["id"], fields, questions, "at_desk" if is_staff else "awaiting_dropoff", data)
        note = f"Logged at desk · {location}" if is_staff else f"Reported by a student · {location}"
        add_event(con, item_id, user["id"], "logged", note)
        # A student's ID card waits for confirm-dropoff: the owner must not be told to collect a card that isn't there yet.
        owner_notified = bool(is_id_card and is_staff and logic.route_id_card(con, item_id, location, fields["usn"], user["id"]))

    item = get_found(con, item_id)
    matches_notified = 0 if is_id_card else logic.match_found_item(con, item)
    extra = {"matches_notified": matches_notified, "owner_notified": owner_notified}
    if is_staff:
        return {**found_with_questions(item), **extra}
    return {**teaser(item), "status": item["status"], **extra}


def matches_search(item, text):
    searched = (item["title"], item["colour"], item["brand"], item["hidden_details"], item["location"], item["usn"],
                CATEGORIES.get(item["category"]))
    return text in " ".join(value or "" for value in searched).lower()


@router.get("/found")
def list_found(status: str = "", q: str = "", _user=Depends(require(*STAFF)), con=Depends(get_con)):
    logic.sweep_expiry(con)
    sql = FOUND_SELECT + (" WHERE f.status = ?" if status else "") + " ORDER BY f.found_at DESC, f.id DESC"
    rows = con.execute(sql, (status,) if status else ()).fetchall()
    text = q.strip().lower()
    return [found_full(row) for row in rows if matches_search(row, text)]


def item_claims(con, item_id):
    rows = con.execute(
        """SELECT c.id, c.status, c.score, c.created_at, u.id AS user_id, u.name, u.usn
           FROM claims c JOIN users u ON u.id = c.user_id WHERE c.item_id = ? ORDER BY c.id""", (item_id,)).fetchall()
    return [{"id": row["id"], "status": row["status"], "score": row["score"], "created_at": row["created_at"],
             "claimant": {"id": row["user_id"], "name": row["name"], "usn": row["usn"]}} for row in rows]


def item_events(con, item_id):
    rows = con.execute(
        """SELECT e.*, u.name AS actor_name, u.role AS actor_role
           FROM events e LEFT JOIN users u ON u.id = e.actor_id
           WHERE e.item_id = ? ORDER BY e.created_at, e.id""", (item_id,)).fetchall()
    return [{"id": row["id"], "item_id": row["item_id"], "actor_id": row["actor_id"], "action": row["action"],
             "note": row["note"], "created_at": row["created_at"], "actor_name": row["actor_name"] or "System",
             "actor_role": row["actor_role"]} for row in rows]


@router.get("/found/{item_id}")
def found_item(item_id: int, user=Depends(current_user), con=Depends(get_con)):
    item = get_found(con, item_id)
    if user["role"] in STAFF:
        return {**found_with_questions(item), "claims": item_claims(con, item_id), "events": item_events(con, item_id)}
    if item["status"] != "at_desk" or item["is_id_card"]:
        raise HTTPException(404, "Item not found.")
    return teaser(item)


def tell_people_it_arrived(con, item, guard):
    label = CATEGORIES[item["category"]].lower()
    notify(con, item["finder_id"], f"Thanks! The {label} you found is now at the {DESK}.", "/home")
    owners = con.execute(
        """SELECT DISTINCT l.user_id FROM matches m JOIN lost_reports l ON l.id = m.lost_id
           WHERE m.found_id = ? AND l.status = 'open'""", (item["id"],)).fetchall()
    for owner in owners:
        notify(con, owner["user_id"], seed.alert_text(item), "/home")
    add_event(con, item["id"], guard["id"], "dropoff_confirmed", f"Received at the desk by {guard['name']}")


@router.post("/found/{item_id}/confirm-dropoff")
def confirm_dropoff(item_id: int, guard=Depends(require(*STAFF)), con=Depends(get_con)):
    get_found(con, item_id)
    with write_tx(con):
        changed = con.execute("UPDATE found_items SET status = 'at_desk' WHERE id = ? AND status = 'awaiting_dropoff'",
                              (item_id,)).rowcount
        if not changed:
            raise HTTPException(409, "This item is not waiting for drop-off.")
        item = get_found(con, item_id)
        tell_people_it_arrived(con, item, guard)
        if item["is_id_card"]:
            logic.route_id_card(con, item_id, item["location"], item["usn"], guard["id"])
    if not item["is_id_card"]:
        logic.match_found_item(con, item)
    return found_full(get_found(con, item_id))


@router.post("/found/{item_id}/dispose")
def dispose(item_id: int, body: DisposeIn, admin=Depends(require("admin")), con=Depends(get_con)):
    if body.action not in ("donated", "disposed"):
        raise HTTPException(400, "Action must be donated or disposed.")
    get_found(con, item_id)
    logic.sweep_expiry(con)
    with write_tx(con):
        changed = con.execute("UPDATE found_items SET status = ? WHERE id = ? AND status = 'expired'",
                              (body.action, item_id)).rowcount
        if not changed:
            raise HTTPException(409, "Only expired items can be donated or disposed.")
        add_event(con, item_id, admin["id"], body.action, f"Marked {body.action} by {admin['name']}")
    return found_full(get_found(con, item_id))
