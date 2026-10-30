"""The rules of the app: expiry, matching, questions, scoring, serial match, ID-card routing.
AI first, then the fallback from the contract. Functions that take `con` and call the AI must run
with no write transaction open."""
import re, secrets
from datetime import datetime, timedelta

import ai, prompts
from constants import DESK, MAX_ATTEMPTS
from core import FOUND_SELECT, LOST_SELECT, add_event, days_ago, notify, now, seed, write_tx

EXPIRY_DAYS = 30
MATCH_WINDOW = timedelta(days=14)
MATCH_THRESHOLD = 60
MAX_MATCH_CANDIDATES = 10
OPEN_ITEM_STATUSES = ("at_desk", "awaiting_dropoff")
STOP_WORDS = set("the a an and with of on in at to is it my was its for from near lost found has have this that "
                 "i me one some there their our very small big".split())
VERDICT_VALUE = {"match": 1, "partial": 0.5, "no": 0}
VERDICT_NOTE = {"match": "Matches the hidden detail.", "partial": "Some words match the hidden detail.",
                "no": "Doesn't match the hidden detail."}
EXPIRABLE_SQL = """
    SELECT id FROM found_items f WHERE f.status = 'at_desk' AND f.found_at <= ?
      AND NOT EXISTS (SELECT 1 FROM claims c WHERE c.item_id = f.id AND c.status IN ('pending', 'approved'))"""


# ---------- expiry (no cron: runs when certain pages load) ----------
def sweep_expiry(con):
    cutoff = days_ago(EXPIRY_DAYS)
    # Read first, so routine page loads never take the write lock.
    if not con.execute(EXPIRABLE_SQL, (cutoff,)).fetchone():
        return
    with write_tx(con):
        for row in con.execute(EXPIRABLE_SQL, (cutoff,)).fetchall():
            con.execute("UPDATE found_items SET status = 'expired' WHERE id = ?", (row["id"],))
            add_event(con, row["id"], None, "expired", "30 days at the desk with no approved claim")


# ---------- text helpers (pure) ----------
def tokens(text):
    words = re.split(r"[^a-z0-9]+", str(text or "").lower())
    return {word for word in words if len(word) > 1 and word not in STOP_WORDS}


def clamp_score(value, low=0, high=100):
    return max(low, min(high, round(value)))


def normalise_serial(text):
    return re.sub(r"[^A-Z0-9]", "", str(text or "").upper())


def serial_match(vault_serial, found_serial, hidden_details):
    """True/False when there is something to compare, None when there isn't (contract)."""
    vault = normalise_serial(vault_serial)
    found = normalise_serial(found_serial)
    hidden = normalise_serial(hidden_details)
    if len(vault) < 4 or not (found or hidden):
        return None
    return vault == found or vault in hidden


# ---------- questions ----------
def make_questions(con, hidden_details):
    out, _source = ai.ask_json(con, "questions", prompts.QUESTIONS_PROMPT, prompts.valid_questions,
                               texts=prompts.questions_texts(hidden_details))
    if out:
        return prompts.number_questions(out["questions"])
    return prompts.generic_questions(hidden_details)


# ---------- claim attempts (pure) ----------
def blocked_reason(user, item, attempt_statuses):
    """attempt_statuses: this user's claims on this item, without `closed` ones. Order is the contract's."""
    if user["flagged"]:
        return "flagged"
    if item["finder_id"] == user["id"]:
        return "finder"
    if item["status"] != "at_desk" or item["is_id_card"]:
        return "unavailable"
    if "pending" in attempt_statuses:
        return "pending"
    if len(attempt_statuses) >= MAX_ATTEMPTS:
        return "attempts"
    return None


# ---------- scoring ----------
def _question_result(question, answer, verdict, note):
    return {"question_id": question["id"], "q": question["q"], "expected": question["expected"],
            "answer": answer, "verdict": verdict, "note": note}


def _fallback_verdict(expected, answer):
    expected_words = tokens(expected)
    share = len(expected_words & tokens(answer)) / max(1, len(expected_words))
    if share >= 0.6:
        return "match"
    return "partial" if share > 0 else "no"


def fallback_score(item, questions, given, description):
    """Contract rule 4. `given` maps question id to the answer text."""
    per_question = []
    for question in questions:
        answer = given.get(question["id"], "")
        verdict = _fallback_verdict(question["expected"], answer)
        per_question.append(_question_result(question, answer, verdict, VERDICT_NOTE[verdict]))
    q = sum(VERDICT_VALUE[p["verdict"]] for p in per_question) / max(1, len(per_question))
    hidden_words = tokens(item["hidden_details"])
    d = min(1, 1.5 * len(hidden_words & tokens(description)) / max(1, len(hidden_words)))
    matched = sum(p["verdict"] == "match" for p in per_question)
    return {"score": clamp_score(100 * (0.75 * q + 0.25 * d), 3, 97), "per_question": per_question,
            "summary": f"Keyword overlap: {matched} of {len(per_question)} answers match the hidden details.",
            "ai_source": "fallback"}


def score_claim(con, item, questions, description, answers):
    out, source = ai.ask_json(con, "score", prompts.SCORE_PROMPT, lambda d: prompts.valid_score(d, len(questions)),
                              texts=prompts.score_texts(item, questions, description, answers))
    given = {a["question_id"]: a["answer"] for a in answers}
    if not out:
        return fallback_score(item, questions, given, description)
    per_question = [_question_result(q, given.get(q["id"], ""), p["verdict"], p["note"])
                    for q, p in zip(questions, out["per_question"])]
    return {"score": clamp_score(out["score"]), "per_question": per_question, "summary": out["summary"],
            "ai_source": source}


def compare_photos(con, vault_item_id, item_id):
    """Vault photo vs found photo, for the guard's review screen. Honest when it can't check."""
    unavailable = {"same": "unclear", "reason": "Couldn't check automatically. Compare the two photos by eye.",
                   "ai_source": "unavailable"}
    vault_photo = con.execute("SELECT photo FROM vault_items WHERE id = ?", (vault_item_id,)).fetchone()["photo"]
    found_photo = con.execute("SELECT photo FROM found_items WHERE id = ?", (item_id,)).fetchone()["photo"]
    if not vault_photo or not found_photo:
        return unavailable
    out, source = ai.ask_json(con, "compare", prompts.COMPARE_PROMPT, prompts.valid_compare,
                              texts=prompts.compare_texts(), images=[vault_photo, found_photo])
    return {"same": out["same"], "reason": out["reason"], "ai_source": source} if out else unavailable


# ---------- matching ----------
def fallback_match_score(lost, found):
    """Contract rule 2. Capped at 99: the formula can pass 100, which the matches table refuses."""
    lost_words = tokens(" ".join((lost["description"], lost["colour"], lost["brand"])))
    found_words = tokens(" ".join((found["title"], found["colour"], found["brand"], found["hidden_details"],
                                   found["visible_marks"])))
    same_place = 5 if lost["location"] == found["location"] else 0
    overlap = len(lost_words & found_words) / max(3, min(len(lost_words), len(found_words)))
    return min(99, round(40 + same_place + 60 * overlap))


def within_match_window(lost, found):
    gap = datetime.fromisoformat(found["found_at"]) - datetime.fromisoformat(lost["lost_at"])
    return abs(gap) <= MATCH_WINDOW


def _strong_matches(con, subject_text, candidates, candidate_text, fallback):
    """Return [(candidate, score, reason, source)] scoring at least the threshold. No DB writes except the AI cache."""
    if not candidates:
        return []
    texts = [candidate_text(row) for row in candidates]
    out, source = ai.ask_json(con, "match", prompts.MATCH_PROMPT, lambda d: prompts.valid_match(d, len(texts)),
                              texts=prompts.match_texts(subject_text, texts))
    if out:  # The answer's id is the candidate's position in the prompt, starting at 1.
        scored = [(candidates[m["id"] - 1], clamp_score(m["score"]), m["reason"], source) for m in out["matches"]]
    else:
        scored = [(row, fallback(row), "Same category, similar description", "fallback") for row in candidates]
    return [match for match in scored if match[1] >= MATCH_THRESHOLD]


def _save_matches(con, pairs):
    """pairs: [(lost, found, score, reason, source)]. Notifies the owner only for a match that is new."""
    if not pairs:
        return 0
    new_matches = 0
    with write_tx(con):
        for lost, found, score, reason, source in pairs:
            inserted = con.execute(
                """INSERT OR IGNORE INTO matches (lost_id, found_id, score, reason, source, created_at)
                   VALUES (?,?,?,?,?,?)""", (lost["id"], found["id"], score, reason, source, now())).rowcount
            if inserted:
                notify(con, lost["user_id"], seed.alert_text(found), "/home")
                new_matches += 1
    return new_matches


def match_found_item(con, found):
    """A new or newly dropped-off found item against open lost reports. Returns how many owners were alerted."""
    rows = con.execute(LOST_SELECT + " WHERE status = 'open' AND category = ? AND user_id != ? ORDER BY id",
                       (found["category"], found["finder_id"])).fetchall()
    # shortcut: only the 10 oldest candidates go to the AI (plan 3c), to stay in one prompt; rank by date if a real campus overflows it.
    candidates = [lost for lost in rows if within_match_window(lost, found)][:MAX_MATCH_CANDIDATES]
    matches = _strong_matches(con, prompts.found_text(found), candidates, prompts.lost_text,
                              lambda lost: fallback_match_score(lost, found))
    return _save_matches(con, [(lost, found, score, reason, source) for lost, score, reason, source in matches])


def match_lost_report(con, lost):
    """A new lost report against found items. ID cards never match: they go to their owner by USN."""
    rows = con.execute(
        FOUND_SELECT + """ WHERE f.status IN ('at_desk', 'awaiting_dropoff') AND f.is_id_card = 0
                           AND f.category = ? AND f.finder_id != ? ORDER BY f.id""",
        (lost["category"], lost["user_id"])).fetchall()
    # shortcut: only the 10 oldest candidates go to the AI (plan 3c), to stay in one prompt; rank by date if a real campus overflows it.
    candidates = [found for found in rows if within_match_window(lost, found)][:MAX_MATCH_CANDIDATES]
    matches = _strong_matches(con, prompts.lost_text(lost), candidates, prompts.found_text,
                              lambda found: fallback_match_score(lost, found))
    return _save_matches(con, [(lost, found, score, reason, source) for found, score, reason, source in matches])


# ---------- handover codes and ID cards ----------
def new_handover_code(con):
    """Call inside write_tx, so no other request can take the same code before this one is saved."""
    while True:
        code = str(100000 + secrets.randbelow(900000))
        taken = con.execute("SELECT 1 FROM claims WHERE handover_code = ? AND status = 'approved'", (code,)).fetchone()
        if not taken:
            return code


def route_id_card(con, item_id, location, usn, actor_id):
    """Call inside write_tx, once the card is at the desk. Returns True if its owner has an account."""
    owner = usn and con.execute("SELECT id, name FROM users WHERE usn = ? AND active = 1", (usn,)).fetchone()
    if not owner:
        return False
    code = new_handover_code(con)
    moment = now()
    con.execute(
        """INSERT INTO claims (item_id, user_id, description, summary, status, handover_code, decided_by, decided_at, created_at)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        (item_id, owner["id"], "ID card routed by USN", "Matched by USN on the card", "approved", code, actor_id, moment, moment))
    con.execute("UPDATE found_items SET status = 'reserved' WHERE id = ?", (item_id,))
    add_event(con, item_id, actor_id, "claim_approved", f"ID card routed to {owner['name']} by USN")
    notify(con, owner["id"], f"Your college ID card was found at {location}. "
                             f"Collect it from the {DESK} with code {code}.", "/claims")
    return True
