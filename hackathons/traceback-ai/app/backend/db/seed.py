"""Create and fill the SQLite DB. Run: python3 db/seed.py   (drops and recreates it every time)

Everything here is invented demo data, not a real record from BMSCE or anywhere else.
It mirrors seed() in app/frontend/src/mock.js in the same order, so ids, ages, tokens and codes match the mock.
Dates are relative to the moment of seeding, so "31 days at the desk" stays true whenever it runs.
"""
import itertools, json, os, sqlite3, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))  # backend/, for the modules below

import ai, prompts  # noqa: E402
import demo_images  # noqa: E402
from constants import CATEGORIES, DESK  # noqa: E402
from security import hash_password  # noqa: E402

# Only read argv when run directly: under `uvicorn main:app`, argv[1] would be "main:app".
DB = Path(sys.argv[1] if __name__ == "__main__" and len(sys.argv) > 1
          else os.environ.get("DB_PATH", HERE / "app.db"))
PHONE_PNG = HERE / "demo" / "phone.png"

DEMO_PASSWORD = "demo1234"
ANANYA_VAULT_PHONE_TOKEN = "p3Hn8Wq2LmZa"
DEMO_QR_TOKEN = "c7Qm2xVb9TzR"  # also in frontend constants.js

USERS = [  # (id, name, email, role, usn, rejected_claims)
    (1, "Kavitha Rao", "admin@bmsce.ac.in", "admin", None, 0),
    (2, "Ramesh Gowda", "guard@bmsce.ac.in", "guard", None, 0),
    (3, "Suresh Kumar", "suresh.security@gmail.com", "guard", None, 0),
    (4, "Ananya Sharma", "ananya@bmsce.ac.in", "student", "1BM23CS024", 0),
    (5, "Rahul Verma", "rahul@bmsce.ac.in", "student", "1BM23ME101", 4),
    (6, "Priya Nair", "priya@bmsce.ac.in", "student", "1BM23EC045", 0),
    (7, "Karthik Reddy", "karthik@bmsce.ac.in", "student", "1BM23CS056", 0),
    (8, "Sneha Patil", "sneha@bmsce.ac.in", "student", "1BM24IS012", 0),
    (9, "Arjun Hegde", "arjun@bmsce.ac.in", "student", "1BM22ME077", 0),
    (10, "Divya Menon", "divya@bmsce.ac.in", "student", "1BM23CV031", 0),
    (11, "Mohammed Faiz", "faiz@bmsce.ac.in", "student", "1BM24CS118", 0),
]
ROLES = {user[0]: user[3] for user in USERS}
NAMES = {user[0]: user[1] for user in USERS}
USNS = {user[0]: user[4] for user in USERS}

FIRST_ITEM_ID = 101
FOUND_ITEMS = [  # ids run from 101: (days ago, category, title, colour, brand, location, status, hidden details, finder id)
    (0.2, "bottle", "Water bottle", "Blue", "Milton", "Library", "at_desk", 'Name "Sneha" written under the base in marker, dent near the cap', 2),
    (1, "earphones", "Earphones", "Black", "boAt", "Canteen", "at_desk", "Red dot sticker on the left bud, 'AK' scratched on the case lid", 3),
    (1.5, "umbrella", "Umbrella", "Black", "", "CSE Block", "at_desk", "One broken spoke near the handle, wooden handle wrapped in tape", 2),
    (2, "book", "Textbook", "", "", "Library", "at_desk", "Data Structures textbook, pencil notes in chapter 4, name torn off the first page", 8),
    (2.5, "charger", "Laptop charger", "White", "Dell", "Library", "at_desk", "65W, black tape on the cable near the plug", 2),
    (3, "wallet", "Wallet", "Brown", "Woodland", "Canteen", "at_desk", "₹350 cash, Namma Metro card, small photo of a dog", 3),
    (4, "keys", "Keys", "Silver", "", "Parking", "at_desk", "Two keys on a Royal Enfield keychain with a small bell", 2),
    (4.5, "bag", "Backpack", "Grey", "Wildcraft", "Auditorium", "awaiting_dropoff", "Physics lab record inside, broken zip on the front pocket", 11),
    (5, "calculator", "Calculator", "Grey", "Casio", "Labs Block", "at_desk", 'fx-991ES Plus, initials "PN" etched on the back, battery cover missing', 3),
    (6, "bottle", "Water bottle", "Steel", "", "Canteen", "at_desk", "Steel flask with a cat sticker, dented at the bottom", 2),
    (6.5, "earphones", "Earbuds", "White", "Apple", "Library", "reserved", 'AirPods Pro, blue silicone cover, letter "P" written inside the lid', 2),
    (7, "jewellery", "Ring", "Gold", "", "Hostel", "at_desk", 'Thin gold band with a small red stone, engraved "S&R" inside', 3),
    (8, "book", "Notebook", "", "Classmate", "Library", "returned", 'Lab notebook, "Karthik" on the cover, DSA notes', 2),
    (9, "id_card", "ID card", "", "", "Sports Ground", "returned", "College ID card", 3),
    (10, "phone", "Phone", "Blue", "Redmi", "Canteen", "returned", "Cracked back glass, Spider-Man case", 2),
    (11, "bottle", "Water bottle", "Green", "Tupperware", "Sports Ground", "returned", 'Green lid, "SP" scratched on the side', 3),
    (12, "laptop", "Laptop", "Silver", "HP", "Library", "returned", "NASA and GitHub stickers on the lid, small dent on the left corner", 2),
    (13, "charger", "Phone charger", "Black", "Samsung", "Canteen", "returned", "25W brick, one bent pin", 2),
    (14, "umbrella", "Umbrella", "Navy", "", "Main Gate", "returned", 'Auto-open button stuck, tag with initials "MF"', 3),
    (15, "keys", "Keys", "", "", "Hostel", "returned", "Hostel room 214 tag, small torch on the ring", 2),
    (17, "wallet", "Wallet", "Black", "", "Library", "returned", "Library card and ₹120, torn inner pocket", 3),
    (18, "bag", "Tote bag", "Beige", "", "Canteen", "returned", 'Printed "Bengaluru" on the side, lunch box inside', 2),
    (19, "bottle", "Water bottle", "Blue", "", "Library", "returned", "Blue bottle, Marvel sticker", 3),
    (20, "calculator", "Calculator", "Black", "Casio", "Mechanical Block", "returned", "fx-82MS, name scratched off the back", 2),
    (22, "book", "Book", "", "", "Library", "returned", "Engineering Graphics book, roll number on the inside cover", 3),
    (26, "bottle", "Water bottle", "Pink", "Milton", "Canteen", "at_desk", "Pink bottle, unicorn sticker, cracked cap", 2),
    (28, "umbrella", "Umbrella", "Red", "", "Admin Block", "at_desk", "Red umbrella with white polka dots, short handle", 3),
    (31, "bottle", "Water bottle", "Black", "Cello", "Canteen", "at_desk", "Black bottle with a strap, no markings", 2),
    (33, "book", "Notebook", "", "", "Library", "at_desk", "Rough notebook with physics problems, no name", 3),
    (34, "charger", "Charger", "White", "", "Back Gate", "at_desk", "White USB-C cable, frayed near the end", 2),
    (35, "other", "Lunch box", "Steel", "", "Canteen", "donated", "Three-tier steel lunch box", 2),
]

# ---------- pre-seeded AI answers: the demo script's exact inputs (mock-check.mjs) and outputs ----------
DEMO_PHONE_EXTRACT = {"category": "phone", "title": "Phone", "colour": "Black", "brand": "Samsung",
                      "visible_marks": "Screen crack near the bottom-left corner"}
DEMO_PHONE_HIDDEN = "BTS wallpaper, cracked bottom-left"
DEMO_PHONE_QUESTIONS = [{"q": "What is on the lock-screen wallpaper?", "expected": "BTS"},
                        {"q": "Where is the screen cracked?", "expected": "bottom-left corner"}]
ANANYA_LOST_DESCRIPTION = "Black Samsung Galaxy S23 phone with a BTS wallpaper, in a black Spigen case. Lost near the main gate while leaving."
EARPHONES_ID = 102
EARPHONES_QUESTIONS = [{"q": "What mark is on the left earbud?", "expected": "red dot sticker"},
                       {"q": "What is scratched on the case lid?", "expected": "AK"}]
ANANYA_DESCRIPTION = "Black Samsung Galaxy S23 with a BTS wallpaper, screen cracked at the bottom-left"
ANANYA_ANSWERS = ["BTS", "bottom-left corner"]
ANANYA_SCORE = {
    "score": 94,
    "per_question": [{"verdict": "match", "note": "Names the BTS wallpaper from the hidden details."},
                     {"verdict": "match", "note": "Gives the exact corner where the screen is cracked."}],
    "summary": "Both secret answers match exactly (BTS wallpaper, crack at the bottom-left). "
               "Description gets the colour and brand right.",
}
RAHUL_DESCRIPTION = "Black earphones I lost in the canteen"
RAHUL_ANSWER = "not sure, a logo maybe"  # the same guess for both questions
RAHUL_SCORE = {
    "score": 18,
    "per_question": [{"verdict": "no", "note": "No mention of the red dot sticker."},
                     {"verdict": "no", "note": "No mention of the AK scratch."}],
    "summary": "Neither answer mentions the red dot sticker or the 'AK' scratch. "
               "Description only repeats the public category and a guessed colour.",
}
DEMO_PHONE_MATCH = {"matches": [{"id": 1, "score": 92, "reason": "Black Samsung phone with a BTS wallpaper, same location."}]}
DEMO_PHONE_COMPARE = {"same": "yes", "reason": "Both photos show the same black phone shape; the found one has a new crack at the bottom-left."}

NOTES = {"match": "Matches the hidden detail.", "partial": "Some words match the hidden detail.",
         "no": "Doesn't match the hidden detail."}


def iso(moment):
    """The one timestamp format the whole app uses, e.g. 2026-10-29T08:15:00.000Z (sorts correctly as text)."""
    return moment.strftime("%Y-%m-%dT%H:%M:%S.") + f"{moment.microsecond // 1000:03d}Z"


def alert_text(found):
    """Same wording as the match alert in contract.md: never reveals the item's details."""
    label = CATEGORIES[found["category"]].lower()
    if found["status"] == "at_desk":
        return f"A {label} that may be yours was handed in at the {DESK}. Claim it."
    return f"A {label} that may be yours was found and is being dropped at the {DESK}."


def placeholder_photo(category):
    return demo_images.placeholder(category, CATEGORIES[category])


def build_rows(now):
    """Return {table: rows} in foreign-key order. One id counter is shared by all tables, as in mock.js."""
    next_id = itertools.count(1001).__next__

    def at(days_ago, hours_later=0):
        return iso(now - timedelta(days=days_ago) + timedelta(hours=hours_later))

    events, claims, lost_reports, matches, vault_items, threads, messages, notifications = [], [], [], [], [], [], [], []

    def event(item_id, actor_id, action, note, created_at):
        events.append({"id": next_id(), "item_id": item_id, "actor_id": actor_id, "action": action,
                       "note": note, "created_at": created_at})

    users = []
    for user_id, name, email, role, usn, rejected in USERS:
        password_hash, salt = hash_password(DEMO_PASSWORD)
        users.append({"id": user_id, "name": name, "email": email, "usn": usn, "role": role,
                      "password_hash": password_hash, "salt": salt, "flagged": 0, "rejected_claims": rejected,
                      "active": 1, "created_at": at(60)})

    # ---------- found items and their first custody events ----------
    found_items = {}  # by id, so the claims below can update them
    for item_id, row in enumerate(FOUND_ITEMS, FIRST_ITEM_ID):
        days, category, title, colour, brand, location, status, hidden, finder = row
        is_id_card = category == "id_card"
        if is_id_card:
            questions = []
        elif item_id == EARPHONES_ID:
            questions = prompts.number_questions(EARPHONES_QUESTIONS)
        else:
            questions = prompts.generic_questions(hidden)
        found_items[item_id] = {
            "id": item_id, "finder_id": finder, "category": category, "title": title, "colour": colour, "brand": brand,
            "serial": "", "hidden_details": hidden, "visible_marks": "", "questions_json": json.dumps(questions),
            "photo": placeholder_photo(category), "location": location, "found_at": at(days), "status": status,
            "is_id_card": int(is_id_card), "usn": "1BM23CV031" if is_id_card else None, "returned_at": None,
            "created_at": at(days),
        }
        by_student = ROLES[finder] == "student"
        event(item_id, finder, "logged",
              f"{'Reported by a student' if by_student else 'Logged at desk'} · {location}", at(days))
        if by_student and status != "awaiting_dropoff":
            event(item_id, 2, "dropoff_confirmed", "Received at the desk by Ramesh Gowda", at(days - 0.1))
        if status == "donated":
            event(item_id, None, "expired", "30 days at the desk with no approved claim", at(days - 30))
            event(item_id, 1, "donated", "Donated to NSS drive", at(days - 31))

    # ---------- claims ----------
    def add_claim(item_id, user_id, status, score, days_ago, description=None, answer_texts=None, verdicts=None,
                  summary=None, handover_code=None):
        found = found_items[item_id]
        questions = json.loads(found["questions_json"])
        good = status != "rejected"
        per_question = []
        for i, question in enumerate(questions):
            verdict = verdicts[i] if verdicts else ("match" if good else "no")
            answer = answer_texts[i] if answer_texts else (question["expected"] if good else "I don't remember exactly")
            per_question.append({"question_id": question["id"], "q": question["q"], "expected": question["expected"],
                                 "answer": answer, "verdict": verdict, "note": NOTES[verdict]})
        if not description:
            guess = f"{found['colour']} {CATEGORIES[found['category']].lower()}, lost it around {found['location']}".strip()
            description = found["hidden_details"] if good else guess
        ai_source = "cache"
        if found["is_id_card"]:  # routed by USN, so the AI never scored it (contract: score null)
            score, ai_source, description, summary = None, None, "ID card routed by USN", "Matched by USN on the card"
        claim = {
            "id": next_id(), "item_id": item_id, "user_id": user_id, "description": description,
            "answers_json": json.dumps([{"question_id": p["question_id"], "answer": p["answer"]} for p in per_question]),
            "per_question_json": json.dumps(per_question), "vault_item_id": None, "score": score, "serial_match": None,
            "summary": summary or ("Answers match the hidden details." if good else "Answers are generic guesses."),
            "ai_source": ai_source, "status": status, "handover_code": handover_code, "reject_reason": None,
            "decided_by": None if status == "pending" else 2, "decided_at": None if status == "pending" else at(days_ago - 0.3),
            "created_at": at(days_ago),
        }
        claims.append(claim)
        claim_id = claim["id"]
        event(item_id, user_id, "claim_submitted", f"Claim #{claim_id} by {NAMES[user_id]}", at(days_ago))
        if status == "rejected":
            event(item_id, 2, "claim_rejected", f"Claim #{claim_id} rejected by Ramesh Gowda", at(days_ago - 0.3))
        if status in ("approved", "handed_over"):
            event(item_id, 2, "claim_approved", f"Claim #{claim_id} approved by Ramesh Gowda", at(days_ago - 0.3))
        if status == "handed_over":
            found["returned_at"] = at(days_ago - 0.6)
            event(item_id, 2, "handed_over",
                  f"Handed to {NAMES[user_id]} ({USNS[user_id]}) by Ramesh Gowda · college ID checked", found["returned_at"])
        return claim

    # Rahul's 4 rejected guesses: the demo's 5th rejection flags him.
    add_claim(115, 5, "rejected", 22, 9.5)
    add_claim(117, 5, "rejected", 12, 11.5)
    add_claim(121, 5, "rejected", 15, 16.5)
    add_claim(124, 5, "rejected", 19, 19.5)
    returned_to = {113: 7, 114: 10, 115: 11, 116: 8, 117: 9, 118: 6, 119: 11, 120: 7, 121: 9, 122: 6, 123: 8, 124: 9, 125: 10}
    for item_id, owner in returned_to.items():
        found_days_ago = FOUND_ITEMS[item_id - FIRST_ITEM_ID][0]
        add_claim(item_id, owner, "handed_over", 72 + (item_id * 7) % 24, found_days_ago - 0.5 - (item_id % 4) * 0.8)
    # Divya's weak claim was closed when Priya's was approved. Wording differs from the mock: its verdicts disagreed with a score of 31.
    add_claim(111, 10, "closed", 31, 6, description="White Apple earbuds I lost in the library last week",
              answer_texts=["A sticker on the case, I think", "Nothing inside", "Library, last week"],
              verdicts=["no", "no", "partial"],
              summary="Category and place are right, but nothing about the blue cover or the letter inside the lid.")
    add_claim(111, 6, "approved", 91, 5.5, handover_code="482913")
    pending = add_claim(106, 9, "pending", 41, 0.5, description="Brown Woodland wallet with my metro card and some cash",
                        answer_texts=["Nothing special, a bit worn out", "Metro card and around 300 rupees", "Canteen, Monday at lunch"],
                        verdicts=["no", "partial", "partial"],
                        summary="Metro card and cash are right, but no mention of the dog photo. "
                                "Could be the owner; ask about the photo at the desk.")

    # ---------- lost reports: Ananya's phone report from yesterday is the demo's match target ----------
    def add_lost(user_id, category, description, colour, brand, location, days_ago, status="open"):
        report = {"id": next_id(), "user_id": user_id, "category": category, "description": description, "colour": colour,
                  "brand": brand, "location": location, "lost_at": at(days_ago + 0.2), "photo": None, "vault_item_id": None,
                  "status": status, "created_at": at(days_ago)}
        lost_reports.append(report)
        return report

    lost_ananya = add_lost(4, "phone", ANANYA_LOST_DESCRIPTION, "Black", "Samsung", "Main Gate", 1)
    lost_sneha = add_lost(8, "bottle", "Blue Milton bottle with my name Sneha under the base", "Blue", "Milton", "Library", 0.1)
    add_lost(6, "earphones", "White AirPods Pro in a blue cover", "White", "Apple", "Library", 7, status="closed")
    lost_karthik = add_lost(7, "bag", "Grey Wildcraft backpack with my physics lab record", "Grey", "Wildcraft", "Auditorium", 5)
    lost_arjun = add_lost(9, "wallet", "Brown Woodland wallet with metro card and some cash", "Brown", "Woodland", "Canteen", 3.2)
    add_lost(10, "umbrella", "Purple umbrella, foldable", "Purple", "", "Library", 4)
    lost_faiz = add_lost(11, "keys", "Bike keys with Royal Enfield keychain", "Silver", "", "Parking", 4.2)
    lost_rahul = add_lost(5, "earphones", "Black earphones", "Black", "", "Canteen", 1.2)

    for report, found_id, score in [(lost_sneha, 101, 88), (lost_karthik, 108, 91), (lost_arjun, 106, 84),
                                    (lost_faiz, 107, 79), (lost_rahul, 102, 62)]:
        matches.append({"id": next_id(), "lost_id": report["id"], "found_id": found_id, "score": score,
                        "reason": "Same category, similar description", "source": "cache", "created_at": report["created_at"]})

    # ---------- Vault with QR tokens ----------
    def add_vault(user_id, name, category, serial, marks, qr_token, days_ago, photo=None):
        item = {"id": next_id(), "user_id": user_id, "name": name, "category": category, "serial": serial, "marks": marks,
                "photo": photo or placeholder_photo(category), "qr_token": qr_token, "created_at": at(days_ago)}
        vault_items.append(item)
        return item

    vault_phone = add_vault(4, "Samsung Galaxy S23", "phone", "356938035643809", "BTS wallpaper, black Spigen case",
                            ANANYA_VAULT_PHONE_TOKEN, 40, photo=demo_images.phone_png(cracked=False))
    add_vault(4, "Casio fx-991ES Plus", "calculator", "CX991-2231", 'Blue tape on the lid, "A.S." under the battery cover', DEMO_QR_TOKEN, 40)
    vault_laptop = add_vault(4, "Lenovo IdeaPad Slim 3", "laptop", "PF3K2L9X", "Sticker of a cat on the lid", "Lp9Rt4Vx2NcQ", 38)
    vault_keys = add_vault(7, "Bike keys", "keys", "", "Yamaha key, red rubber cover", "Ky7Wm3Bz8HdE", 30)
    add_vault(6, "AirPods Pro", "earphones", "GX7PQ2LM0C6J", 'Blue silicone cover, "P" inside the lid', "Ap2Xn6Qs9TgF", 25)
    add_vault(9, "Wallet", "wallet", "", "Brown Woodland, photo of my dog inside", "Wl4Hc8Jp3ZrK", 20)
    lost_ananya["vault_item_id"] = vault_phone["id"]

    # ---------- anonymous finder threads ----------
    def add_thread(vault_item, secret, days_ago, thread_messages):
        thread = {"id": next_id(), "vault_item_id": vault_item["id"], "finder_secret": secret, "created_at": at(days_ago)}
        threads.append(thread)
        for from_owner, body, hours_later in thread_messages:
            messages.append({"id": next_id(), "thread_id": thread["id"], "from_owner": from_owner, "body": body,
                             "created_at": at(days_ago, hours_later)})

    add_thread(vault_laptop, "sQ8vN2kLm4Rx", 12, [
        (0, "Hi, found a Lenovo laptop in the CSE Block seminar hall. Left it with the guard at the main gate.", 0),
        (1, "Thank you so much! Collected it this evening.", 3)])
    add_thread(vault_keys, "hT3wZ9pBc6Yu", 5, [
        (0, "Found your bike keys near the parking shed.", 0),
        (1, "Thanks a lot! Where can I collect them?", 1),
        (0, "Gave them to the security desk at the main gate.", 2)])

    # ---------- notifications ----------
    for user_id, text, link, days_ago, read in [
        (6, f"Your claim for Earbuds was approved. Show code 482913 at the {DESK} with your college ID.", "/claims", 5.4, 0),
        (8, alert_text(found_items[101]), "/home", 0.1, 0),
        (9, alert_text(found_items[106]), "/home", 3, 0),
        (5, "Your claim for Calculator was not approved.", "/claims", 19.3, 1),
        (5, "Your claim for Wallet was not approved.", "/claims", 16.3, 1),
        (5, alert_text(found_items[102]), "/home", 1, 0),
        (2, "New claim to review: Wallet", f"/guard/claims/{pending['id']}", 0.5, 0),
        (1, "Rahul Verma has 4 rejected claims (flag at 5).", "/admin/fraud", 9.4, 0),
        (4, "Welcome to TraceBackAI. Register your valuables in the Vault and print QR stickers.", "/vault", 40, 1),
    ]:
        notifications.append({"id": next_id(), "user_id": user_id, "text": text, "link": link, "read": read,
                              "created_at": at(days_ago)})

    return {"users": users, "found_items": list(found_items.values()), "vault_items": vault_items,
            "lost_reports": lost_reports, "matches": matches, "claims": claims, "threads": threads,
            "messages": messages, "notifications": notifications, "events": events}


def seed_ai_cache(con):
    """Store each demo answer under the same key the backend will compute, using the same builders in prompts.py."""
    def store(kind, texts, answer, images=()):
        key = ai.cache_key(kind, [t.encode() for t in texts] + list(images))
        con.execute("INSERT INTO ai_cache VALUES (?,?)", (key, json.dumps(answer)))

    phone_photo = PHONE_PNG.read_bytes()
    vault_photo = con.execute("SELECT photo FROM vault_items WHERE qr_token=?", (ANANYA_VAULT_PHONE_TOKEN,)).fetchone()[0]
    phone_questions = prompts.number_questions(DEMO_PHONE_QUESTIONS)
    phone = {**DEMO_PHONE_EXTRACT, "hidden_details": DEMO_PHONE_HIDDEN, "location": "Main Gate"}
    earphones = dict(zip(("colour", "brand", "hidden_details"), con.execute(
        "SELECT colour, brand, hidden_details FROM found_items WHERE id=?", (EARPHONES_ID,)).fetchone()))
    earphone_questions = prompts.number_questions(EARPHONES_QUESTIONS)
    ananya_lost = {"category": "phone", "description": ANANYA_LOST_DESCRIPTION, "colour": "Black", "brand": "Samsung",
                   "location": "Main Gate"}

    store("extract", prompts.extract_texts(), DEMO_PHONE_EXTRACT, images=[phone_photo])
    store("questions", prompts.questions_texts(DEMO_PHONE_HIDDEN), {"questions": DEMO_PHONE_QUESTIONS})
    store("questions", prompts.questions_texts(earphones["hidden_details"]), {"questions": EARPHONES_QUESTIONS})
    store("score", prompts.score_texts(phone, phone_questions, ANANYA_DESCRIPTION,
                                       [{"question_id": i + 1, "answer": a} for i, a in enumerate(ANANYA_ANSWERS)]), ANANYA_SCORE)
    store("score", prompts.score_texts(earphones, earphone_questions, RAHUL_DESCRIPTION,
                                       [{"question_id": q["id"], "answer": RAHUL_ANSWER} for q in earphone_questions]), RAHUL_SCORE)
    store("match", prompts.match_texts(prompts.found_text(phone), [prompts.lost_text(ananya_lost)]), DEMO_PHONE_MATCH)
    store("compare", prompts.compare_texts(), DEMO_PHONE_COMPARE, images=[vault_photo, phone_photo])


def main():
    DB.unlink(missing_ok=True)
    con = sqlite3.connect(DB)
    con.execute("PRAGMA foreign_keys=ON")
    con.executescript((HERE / "schema.sql").read_text())
    tables = build_rows(datetime.now(timezone.utc))
    for table, rows in tables.items():
        columns = list(rows[0])
        con.executemany(f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({', '.join(':' + c for c in columns)})", rows)
    seed_ai_cache(con)
    con.commit()
    counts = {t: con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in (*tables, "sessions", "ai_cache")}
    con.close()
    print(f"Seeded {DB}: {counts}")


if __name__ == "__main__":
    main()
