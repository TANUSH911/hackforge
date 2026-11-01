"""Claiming an item, guard review, approve/reject, and handover at the desk."""
import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import logic
from constants import DESK, FLAG_AFTER_REJECTIONS, MAX_ATTEMPTS
from core import (FOUND_SELECT, STAFF, VAULT_SELECT, add_event, claim_item, found_full, found_with_questions, get_claim,
                  get_con, get_found, get_user, is_high_value, notify, notify_role, now, owned_vault_item, pub_user,
                  require, teaser, vault_item, write_tx)

router = APIRouter()

FLAGGED_MESSAGE = (f"Your account is on hold after {FLAG_AFTER_REJECTIONS} rejected claims. "
                   "Please meet the campus admin with your college ID.")
BLOCKED_ERRORS = {
    "flagged": (403, FLAGGED_MESSAGE),
    "finder": (403, "You reported finding this item, so you cannot claim it."),
    "unavailable": (409, "This item is not available to claim right now."),
    "pending": (409, "You already have a claim under review for this item."),
    "attempts": (409, f"You have used all {MAX_ATTEMPTS} attempts for this item."),
}
BAD_CODE_MESSAGE = "No approved claim with this code. Check the digits."


class AnswerIn(BaseModel):
    question_id: int
    answer: str = Field("", max_length=1000)


class ClaimIn(BaseModel):
    item_id: int
    description: str = Field("", max_length=2000)
    answers: list[AnswerIn] = Field(default_factory=list, max_length=10)
    vault_item_id: int | None = None


class RejectIn(BaseModel):
    reason: str | None = Field(None, max_length=500)


class HandoverIn(BaseModel):
    code: str = Field("", max_length=20)
    id_checked: bool = False


def attempt_statuses(con, user_id, item_id):
    rows = con.execute("SELECT status FROM claims WHERE user_id = ? AND item_id = ? AND status != 'closed'",
                       (user_id, item_id)).fetchall()
    return [row["status"] for row in rows]


def attempts_left(used):
    return max(0, MAX_ATTEMPTS - used)


@router.get("/found/{item_id}/questions")
def claim_questions(item_id: int, user=Depends(require("student")), con=Depends(get_con)):
    item = get_found(con, item_id)
    if item["is_id_card"]:
        raise HTTPException(404, "Item not found.")
    statuses = attempt_statuses(con, user["id"], item_id)
    reason = logic.blocked_reason(user, item, statuses)
    return {"item": teaser(item), "questions": [{"id": q["id"], "q": q["q"]} for q in json.loads(item["questions_json"])] if item["status"] == "at_desk" else [],
            "attempts_used": len(statuses), "attempts_left": attempts_left(len(statuses)),
            "can_claim": reason is None, "blocked_reason": reason}


def check_can_claim(con, user_id, item_id):
    """Reads fresh rows every time, so it also works as the re-check after the slow AI call."""
    user = get_user(con, user_id)
    if user["flagged"]:
        raise HTTPException(*BLOCKED_ERRORS["flagged"])
    item = get_found(con, item_id)
    reason = logic.blocked_reason(user, item, attempt_statuses(con, user_id, item_id))
    if reason:
        raise HTTPException(*BLOCKED_ERRORS[reason])
    return item


def answers_in_question_order(questions, answers):
    given = {a.question_id: a.answer.strip() for a in answers}
    if not all(given.get(q["id"]) for q in questions):
        raise HTTPException(400, "Answer every question.")
    return [{"question_id": q["id"], "answer": given[q["id"]]} for q in questions]


def save_claim(con, user, item, description, answers, vault, result, match):
    claim_id = con.execute(
        """INSERT INTO claims (item_id, user_id, description, answers_json, per_question_json, vault_item_id, score,
                               serial_match, summary, ai_source, status, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,'pending',?)""",
        (item["id"], user["id"], description, json.dumps(answers), json.dumps(result["per_question"]),
         vault["id"] if vault else None, result["score"], None if match is None else int(match), result["summary"],
         result["ai_source"], now())).lastrowid
    add_event(con, item["id"], user["id"], "claim_submitted", f"Claim #{claim_id} by {user['name']}")
    notify_role(con, STAFF, f"New claim to review: {item['title']}", f"/guard/claims/{claim_id}")
    return claim_id


@router.post("/claims")
def submit_claim(body: ClaimIn, user=Depends(require("student")), con=Depends(get_con)):
    item = check_can_claim(con, user["id"], body.item_id)
    description = body.description.strip()
    if len(description) < 10:
        raise HTTPException(400, "Describe the item in a few more words.")
    questions = json.loads(item["questions_json"])
    answers = answers_in_question_order(questions, body.answers)
    vault = owned_vault_item(con, body.vault_item_id, user["id"])
    match = logic.serial_match(vault["serial"], item["serial"], item["hidden_details"]) if vault else None

    # The AI can take 30 s, so it runs before the write lock is taken.
    result = logic.score_claim(con, item, questions, description, answers)

    with write_tx(con):
        check_can_claim(con, user["id"], item["id"])
        claim_id = save_claim(con, user, item, description, answers, vault, result, match)
        used = len(attempt_statuses(con, user["id"], item["id"]))
    return {"id": claim_id, "status": "pending", "attempts_used": used, "attempts_left": attempts_left(used)}


@router.get("/claims/mine")
def my_claims(user=Depends(require("student")), con=Depends(get_con)):
    rows = con.execute(FOUND_SELECT + " WHERE f.id IN (SELECT item_id FROM claims WHERE user_id = ?)", (user["id"],)).fetchall()
    items = {row["id"]: row for row in rows}
    claims = con.execute("SELECT * FROM claims WHERE user_id = ? ORDER BY created_at DESC, id DESC", (user["id"],)).fetchall()
    return [my_claim_out(claim, items[claim["item_id"]], claims) for claim in claims]


def my_claim_out(claim, item, all_claims):
    """No score, no verdicts: a student who could see them could tune their guesses."""
    attempts = [c for c in all_claims if c["item_id"] == claim["item_id"] and c["status"] != "closed"]
    earlier_or_same = [c for c in attempts if c["id"] <= claim["id"]]
    return {"id": claim["id"], "status": claim["status"], "created_at": claim["created_at"],
            "decided_at": claim["decided_at"], "attempt_no": len(earlier_or_same) or None,
            "attempts_left": attempts_left(len(attempts)), "item": claim_item(item),
            "handover_code": claim["handover_code"] if claim["status"] == "approved" else None,
            "reject_reason": claim["reject_reason"]}


@router.get("/claims")
def list_claims(status: str = "", _user=Depends(require(*STAFF)), con=Depends(get_con)):
    sql = """SELECT c.id, c.status, c.score, c.ai_source, c.serial_match, c.created_at, c.item_id,
                    u.id AS user_id, u.name, u.usn, u.flagged, u.rejected_claims
             FROM claims c JOIN users u ON u.id = c.user_id"""
    sql += (" WHERE c.status = ?" if status else "") + " ORDER BY c.created_at DESC, c.id DESC"
    rows = con.execute(sql, (status,) if status else ()).fetchall()
    return [claim_row_out(row, get_found(con, row["item_id"])) for row in rows]


def as_bool_or_none(value):
    return None if value is None else bool(value)


def claim_row_out(row, item):
    return {"id": row["id"], "status": row["status"], "score": row["score"], "ai_source": row["ai_source"],
            "serial_match": as_bool_or_none(row["serial_match"]), "high_value": is_high_value(item["category"]),
            "created_at": row["created_at"], "item": claim_item(item),
            "claimant": {"id": row["user_id"], "name": row["name"], "usn": row["usn"],
                         "flagged": bool(row["flagged"]), "rejected_claims": row["rejected_claims"]}}


def claimant_out(con, claim, item_id):
    history = con.execute(
        """SELECT c.id, c.item_id, c.status, c.score, c.created_at, f.title AS item_title, f.category
           FROM claims c JOIN found_items f ON f.id = c.item_id
           WHERE c.user_id = ? AND c.id != ? ORDER BY c.created_at DESC, c.id DESC""",
        (claim["user_id"], claim["id"])).fetchall()
    return {**pub_user(get_user(con, claim["user_id"])),
            "attempts_on_item": len(attempt_statuses(con, claim["user_id"], item_id)),
            "history": [dict(row) for row in history]}


@router.get("/claims/{claim_id}")
def claim_detail(claim_id: int, _user=Depends(require(*STAFF)), con=Depends(get_con)):
    claim = get_claim(con, claim_id)
    item = get_found(con, claim["item_id"])
    vault = None
    if claim["vault_item_id"] is not None:
        vault = con.execute(VAULT_SELECT + " WHERE id = ?", (claim["vault_item_id"],)).fetchone()
    decided_by = get_user(con, claim["decided_by"])["name"] if claim["decided_by"] else None
    return {"id": claim["id"], "status": claim["status"], "created_at": claim["created_at"],
            "decided_at": claim["decided_at"], "decided_by_name": decided_by, "reject_reason": claim["reject_reason"],
            "description": claim["description"], "score": claim["score"], "summary": claim["summary"],
            "ai_source": claim["ai_source"], "answers": json.loads(claim["per_question_json"]),
            "serial_match": as_bool_or_none(claim["serial_match"]), "vault_item": vault_item(vault) if vault else None,
            "compare": logic.compare_photos(con, vault["id"], item["id"]) if vault else None,
            "high_value": is_high_value(item["category"]), "item": found_with_questions(item),
            "claimant": claimant_out(con, claim, item["id"])}


def close_other_claims(con, item):
    others = con.execute("SELECT id, user_id FROM claims WHERE item_id = ? AND status = 'pending'", (item["id"],)).fetchall()
    for other in others:
        con.execute("UPDATE claims SET status = 'closed' WHERE id = ?", (other["id"],))
        notify(con, other["user_id"], f"Your claim for {item['title']} was closed: the item went to its verified owner. "
                                      "This does not count against you.", "/claims")


@router.post("/claims/{claim_id}/approve")
def approve(claim_id: int, guard=Depends(require(*STAFF)), con=Depends(get_con)):
    get_claim(con, claim_id)
    with write_tx(con):
        claim = get_claim(con, claim_id)
        code = logic.new_handover_code(con)
        # WHERE status = ... plus the row count: of two guards clicking at once, only one can win.
        changed = con.execute(
            """UPDATE claims SET status = 'approved', handover_code = ?, decided_by = ?, decided_at = ?
               WHERE id = ? AND status = 'pending'""", (code, guard["id"], now(), claim_id)).rowcount
        if not changed:
            raise HTTPException(409, "This claim was already decided.")
        changed = con.execute("UPDATE found_items SET status = 'reserved' WHERE id = ? AND status = 'at_desk'",
                              (claim["item_id"],)).rowcount
        if not changed:
            raise HTTPException(409, "This item is no longer at the desk.")
        item = get_found(con, claim["item_id"])
        add_event(con, item["id"], guard["id"], "claim_approved", f"Claim #{claim_id} approved by {guard['name']}")
        notify(con, claim["user_id"], f"Your claim for {item['title']} was approved. "
                                      f"Show code {code} at the {DESK} with your college ID.", "/claims")
        close_other_claims(con, item)
    return {"id": claim_id, "status": "approved"}


def attempts_left_text(left):
    if left <= 0:
        return "No attempts left for this item."
    return f"{left} attempt{'s' if left > 1 else ''} left for this item."


def flag_user(con, claimant, item_id, guard_id):
    count = claimant["rejected_claims"]
    con.execute("UPDATE users SET flagged = 1 WHERE id = ?", (claimant["id"],))
    add_event(con, item_id, guard_id, "user_flagged", f"{claimant['name']} flagged after {count} rejected claims")
    notify_role(con, ("admin",), f"{claimant['name']} was flagged after {count} rejected claims.", "/admin/fraud")


@router.post("/claims/{claim_id}/reject")
def reject(claim_id: int, body: RejectIn | None = None, guard=Depends(require(*STAFF)), con=Depends(get_con)):
    reason = ((body.reason if body else None) or "").strip() or None
    get_claim(con, claim_id)
    with write_tx(con):
        claim = get_claim(con, claim_id)
        changed = con.execute(
            """UPDATE claims SET status = 'rejected', reject_reason = ?, decided_by = ?, decided_at = ?
               WHERE id = ? AND status = 'pending'""", (reason, guard["id"], now(), claim_id)).rowcount
        if not changed:
            raise HTTPException(409, "This claim was already decided.")
        con.execute("UPDATE users SET rejected_claims = rejected_claims + 1 WHERE id = ?", (claim["user_id"],))
        item = get_found(con, claim["item_id"])
        add_event(con, item["id"], guard["id"], "claim_rejected", f"Claim #{claim_id} rejected by {guard['name']}")
        left = attempts_left(len(attempt_statuses(con, claim["user_id"], item["id"])))
        notify(con, claim["user_id"], f"Your claim for {item['title']} was not approved. {attempts_left_text(left)}", "/claims")
        claimant = get_user(con, claim["user_id"])
        if claimant["rejected_claims"] >= FLAG_AFTER_REJECTIONS and not claimant["flagged"]:
            flag_user(con, claimant, item["id"], guard["id"])
        claimant = get_user(con, claim["user_id"])
    return {"id": claim_id, "status": "rejected", "claimant_rejected_claims": claimant["rejected_claims"],
            "claimant_flagged": bool(claimant["flagged"])}


def approved_claim_with_code(con, code):
    row = con.execute("SELECT * FROM claims WHERE handover_code = ? AND status = 'approved'", (code.strip(),)).fetchone()
    if not row:
        raise HTTPException(404, BAD_CODE_MESSAGE)
    return row


@router.get("/handover/{code}")
def handover_lookup(code: str, _user=Depends(require(*STAFF)), con=Depends(get_con)):
    claim = approved_claim_with_code(con, code)
    item = get_found(con, claim["item_id"])
    claimant = get_user(con, claim["user_id"])
    return {"claim_id": claim["id"], "code": claim["handover_code"], "high_value": is_high_value(item["category"]),
            "item": found_full(item),
            "claimant": {"id": claimant["id"], "name": claimant["name"], "usn": claimant["usn"], "email": claimant["email"]}}


@router.post("/handover")
def handover(body: HandoverIn, guard=Depends(require(*STAFF)), con=Depends(get_con)):
    if not body.id_checked:
        raise HTTPException(400, "Check the student's college ID first.")
    with write_tx(con):
        claim = approved_claim_with_code(con, body.code)
        changed = con.execute("UPDATE claims SET status = 'handed_over' WHERE id = ? AND status = 'approved'",
                              (claim["id"],)).rowcount
        if not changed:
            raise HTTPException(404, BAD_CODE_MESSAGE)
        item_id = claim["item_id"]
        con.execute("UPDATE found_items SET status = 'returned', returned_at = ? WHERE id = ?", (now(), item_id))
        item = get_found(con, item_id)
        claimant = get_user(con, claim["user_id"])
        add_event(con, item_id, guard["id"], "handed_over",
                  f"Handed to {claimant['name']} ({claimant['usn']}) by {guard['name']} · college ID checked")
        notify(con, claimant["id"], f"You collected your {item['title'].lower()}. Glad it found its way back!", "/claims")
        con.execute(
            """UPDATE lost_reports SET status = 'closed' WHERE user_id = ? AND status = 'open'
               AND id IN (SELECT lost_id FROM matches WHERE found_id = ?)""", (claimant["id"], item_id))
    return {"ok": True, "claim_id": claim["id"], "item_id": item_id, "status": "returned"}
