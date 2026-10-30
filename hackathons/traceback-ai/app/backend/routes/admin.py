"""Admin: users, fraud panel, analytics, expiry list, audit log."""
import re
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import logic, security
from constants import CATEGORIES, FLAG_AFTER_REJECTIONS, LOCATIONS
from core import FOUND_SELECT, days_since, found_full, get_con, get_user, now, pub_user, require, write_tx

router = APIRouter(prefix="/admin")

WATCHLIST_REJECTIONS = 3
REMINDER_DAYS = 25
MAX_AUDIT_ROWS = 300
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class NewUserIn(BaseModel):
    name: str = Field("", max_length=120)
    email: str = Field("", max_length=254)
    password: str = Field("", max_length=200)
    role: str = "guard"


class UserPatch(BaseModel):
    role: str | None = None
    flagged: bool | None = None
    active: bool | None = None


# ---------- users ----------
@router.get("/users")
def list_users(_admin=Depends(require("admin")), con=Depends(get_con)):
    rows = con.execute(
        """SELECT u.*, (SELECT COUNT(*) FROM claims c WHERE c.user_id = u.id) AS claims_total
           FROM users u ORDER BY u.role, u.name""").fetchall()
    return [{**pub_user(row), "claims_total": row["claims_total"]} for row in rows]


def check_new_user(name, email, password, role):
    if not name:
        raise HTTPException(400, "Enter a name.")
    if not EMAIL_PATTERN.match(email):
        raise HTTPException(400, "Enter a valid email.")
    if len(password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters.")
    if role not in ("guard", "admin"):
        raise HTTPException(400, "Admins can create guard or admin accounts.")


@router.post("/users")
def create_user(body: NewUserIn, _admin=Depends(require("admin")), con=Depends(get_con)):
    name, email = body.name.strip(), body.email.strip().lower()
    check_new_user(name, email, body.password, body.role)
    password_hash, salt = security.hash_password(body.password)
    with write_tx(con):
        if con.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(409, "An account with this email already exists.")
        user_id = con.execute(
            "INSERT INTO users (name, email, role, password_hash, salt, created_at) VALUES (?,?,?,?,?,?)",
            (name, email, body.role, password_hash, salt, now())).lastrowid
    return pub_user(get_user(con, user_id))


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserPatch, admin=Depends(require("admin")), con=Depends(get_con)):
    if user_id == admin["id"] and (body.active is False or (body.role and body.role != "admin")):
        raise HTTPException(400, "You can't deactivate or demote yourself.")
    if body.role is not None and body.role not in ("student", "guard", "admin"):
        raise HTTPException(400, "Unknown role.")
    get_user(con, user_id)
    with write_tx(con):
        if body.role is not None:
            con.execute("UPDATE users SET role = ? WHERE id = ?", (body.role, user_id))
        if body.flagged is not None:
            con.execute("UPDATE users SET flagged = ? WHERE id = ?", (int(body.flagged), user_id))
        if body.flagged is False:  # Otherwise their very next rejection would flag them again.
            con.execute("UPDATE users SET rejected_claims = MIN(rejected_claims, ?) WHERE id = ?",
                        (FLAG_AFTER_REJECTIONS - 1, user_id))
        if body.active is not None:
            con.execute("UPDATE users SET active = ? WHERE id = ?", (int(body.active), user_id))
        if body.active is False:
            con.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
    return pub_user(get_user(con, user_id))


# ---------- fraud panel ----------
def fraud_entry(con, user):
    claims = con.execute(
        """SELECT c.id, c.item_id, f.title AS item_title, f.category, c.status, c.score, c.created_at
           FROM claims c JOIN found_items f ON f.id = c.item_id
           WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC""", (user["id"],)).fetchall()
    return {"user": pub_user(user), "claims": [dict(row) for row in claims]}


@router.get("/flagged")
def flagged_users(_admin=Depends(require("admin")), con=Depends(get_con)):
    flagged = con.execute("SELECT * FROM users WHERE flagged = 1 ORDER BY name").fetchall()
    watchlist = con.execute("SELECT * FROM users WHERE flagged = 0 AND rejected_claims >= ? ORDER BY name",
                            (WATCHLIST_REJECTIONS,)).fetchall()
    return {"flagged": [fraud_entry(con, user) for user in flagged],
            "watchlist": [fraud_entry(con, user) for user in watchlist]}


# ---------- analytics ----------
def is_expiring(item):
    return item["status"] == "expired" or (item["status"] == "at_desk" and days_since(item["found_at"]) >= REMINDER_DAYS)


def average_days_to_return(returned):
    """Mean of (returned_at - found_at), in days with one decimal."""
    if not returned:
        return 0
    gaps = [datetime.fromisoformat(item["returned_at"]) - datetime.fromisoformat(item["found_at"]) for item in returned]
    return round(sum(gap.total_seconds() for gap in gaps) / len(gaps) / 86400, 1)


def stats_kpis(con, items):
    def count(*statuses):
        return sum(item["status"] in statuses for item in items)
    returned = [item for item in items if item["status"] == "returned"]
    finished = count("returned", "expired", "donated", "disposed")
    claim_count = lambda status: con.execute("SELECT COUNT(*) FROM claims WHERE status = ?", (status,)).fetchone()[0]
    return {"items_logged": len(items), "returned": len(returned), "open": count("awaiting_dropoff", "at_desk", "reserved"),
            "return_rate": round(100 * len(returned) / finished) if finished else 0,
            "avg_days_to_return": average_days_to_return(returned), "pending_claims": claim_count("pending"),
            "flagged_users": con.execute("SELECT COUNT(*) FROM users WHERE flagged = 1").fetchone()[0],
            "expiring": sum(is_expiring(item) for item in items), "rejected_claims": claim_count("rejected")}


def stats_heatmap(con, items):
    lost_places = [row["location"] for row in con.execute("SELECT location FROM lost_reports").fetchall()]
    found_places = [item["location"] for item in items]
    return [{"location": place, "lost": lost_places.count(place), "found": found_places.count(place),
             "total": lost_places.count(place) + found_places.count(place)} for place in LOCATIONS]


def stats_by_category(items):
    categories = [item["category"] for item in items]
    counts = [{"category": key, "count": categories.count(key)} for key in CATEGORIES if key in categories]
    return sorted(counts, key=lambda row: row["count"], reverse=True)


@router.get("/stats")
def stats(_admin=Depends(require("admin")), con=Depends(get_con)):
    logic.sweep_expiry(con)
    items = con.execute("SELECT category, location, status, found_at, returned_at FROM found_items").fetchall()
    return {"heatmap": stats_heatmap(con, items), "kpis": stats_kpis(con, items), "by_category": stats_by_category(items)}


# ---------- expiry list and audit log ----------
@router.get("/expiring")
def expiring(_admin=Depends(require("admin")), con=Depends(get_con)):
    logic.sweep_expiry(con)
    rows = con.execute(FOUND_SELECT + " WHERE f.status IN ('expired', 'at_desk') ORDER BY f.found_at, f.id").fetchall()
    return [{**found_full(row), "stage": "expired" if row["status"] == "expired" else "reminder"}
            for row in rows if is_expiring(row)]


@router.get("/events")
def audit_log(item_id: int | None = None, _admin=Depends(require("admin")), con=Depends(get_con)):
    sql = """SELECT e.id, e.item_id, f.title AS item_title, f.category, u.name AS actor_name, u.role AS actor_role,
                    e.action, e.note, e.created_at
             FROM events e LEFT JOIN found_items f ON f.id = e.item_id LEFT JOIN users u ON u.id = e.actor_id"""
    sql += (" WHERE e.item_id = ?" if item_id is not None else "") + " ORDER BY e.created_at DESC, e.id DESC LIMIT ?"
    params = ((item_id,) if item_id is not None else ()) + (MAX_AUDIT_ROWS,)
    return [{**dict(row), "actor_name": row["actor_name"] or "System"} for row in con.execute(sql, params).fetchall()]
