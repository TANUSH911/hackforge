# API contract: TraceBackAI

Single source of truth: the backend implements this and the frontend calls it. `npm run check:mock` walks the plan §8 demo against the mock, which has the same shapes.

## Changes from plan

**Endpoints**
- Added `GET /claims/{id}`, `GET /handover/{code}` and `GET /demo/phone.png`. The review, handover and demo screens need them.
- Dropped `GET /found/{id}/photo`. `GET /photos/{kind}/{id}` covers it.

**Tables**
- `found_items` gains `serial`, `visible_marks`, `returned_at`.
- `claims` renames `verdicts_json` to `per_question_json` and gains `serial_match`, `reject_reason`. Claim status gains `closed` (plan §2 has it, §4 left it out).
- Deleting a Vault item sets `claims.vault_item_id` and `lost_reports.vault_item_id` to NULL and deletes its threads and their messages.
- Questions stay in `found_items.questions_json`, with ids 1, 2, 3 per item, as planned.

**AI**
- `ai.ask_json` only accepts dict answers, so `questions` and `match` answers are wrapped: `{"questions": [...]}`, `{"matches": [...]}`.
- In a `match` answer, `id` is the candidate's position in the prompt (1 = first), not a database id. The demo phone's id isn't known when the cache is seeded, and a different id would miss it. For the same reason no id or date is ever sent to the AI.
- `compare` is pre-seeded too (plan §6 says every demo AI result is), so the review screen shows a verdict offline.

**Added files**
- `app/backend/constants.py`, `security.py`, `prompts.py`, `db/demo_images.py`, `db/check_seed.py`.

**Backend build**
- `GEMINI_MODEL` default changed from `gemini-2.5-flash` (plan §0) to `gemini-3.5-flash-lite`: since 18 Sep 2026 Google limits 2.5 models to users who already used them and tells new projects to use 3.5 Flash-Lite or 3.8 Flash. Both are on the free tier.
- `app/backend/.env` is now loaded automatically.
- `POST /found` for a student returns the real `matches_notified` count, as the mock does; the report-found screen shows it.
- `POST /q/{token}/dropping` also returns 429 after 5 per hour per IP, counted separately from messages.

**Seed differs from the mock on purpose** (ids, ages, tokens and statuses are identical)
- Seeded AI results have `ai_source: "cache"`, because the backend never sends `mock`.
- The returned ID card (item 114) has `score: null`, as this contract says for ID cards.
- Divya's closed claim (item 111) has believable weak answers to fit its score of 31.
- `handed_over` event notes use this contract's wording, naming the guard.

## Environment variables

| Name | Used by | Default | Meaning |
|---|---|---|---|
| `GEMINI_API_KEY` | backend | none | Optional. Without it: pre-seeded answers, then fallbacks |
| `GEMINI_MODEL` | backend | `gemini-3.5-flash-lite` | Gemini model name |
| `DB_PATH` | backend | `app/backend/db/app.db` | SQLite file path. Its folder must exist |
| `RESEED` | backend | unset | `1` = drop and reseed on every start (set on Render) |
| `CORS_ORIGINS` | backend | `*` | Comma-separated allowed origins |
| `VITE_API_URL` | frontend | `http://localhost:8000` | Backend URL, without `/api` |
| `VITE_USE_MOCK` | frontend | `false` | `true` = in-browser mock backend. Anything else uses the real API |
| `VITE_DEMO_MODE` | frontend | `true` | `false` hides the demo logins and the "Demo data" badge. Mock mode always shows them |

`main.py` reads `app/backend/.env` if it exists, so creating that file is enough (see `app/backend/.env.example`). Real environment variables win over the file.

## Conventions

- Base URL: `${VITE_API_URL}/api` (default `http://localhost:8000/api`). JSON everywhere except multipart uploads and photo bytes.
- Auth: `Authorization: Bearer <token>` (token from login/signup, kept in `localStorage` key `tb_token`). Missing/expired token → `401`.
- Roles: `student`, `guard`, `admin`. "staff" = guard or admin. Admin can do everything a guard can.
- Errors: `{"detail": "Human readable message"}` with `400` (validation), `401`, `403` (wrong role / flagged), `404`, `409` (state conflict), `429` (rate limit). The UI shows `detail` as-is, so write it for students.
- Times: ISO 8601 UTC strings (`"2026-10-29T08:15:00.000Z"`), written with `seed.iso(datetime.now(timezone.utc))` so they sort correctly as text. IDs: integers. Field names: snake_case.
- Constants (must match `app/frontend/src/constants.js`):
  - `CATEGORIES`: `phone, laptop, earphones, bottle, wallet, id_card, bag, keys, calculator, charger, umbrella, book, jewellery, other`
  - `LOCATIONS` (**placeholders until Tanush confirms BMSCE names**): `Main Gate, Library, Canteen, Admin Block, CSE Block, Mechanical Block, Hostel, Sports Ground, Auditorium, Parking, Labs Block, Back Gate`
  - `HIGH_VALUE`: `phone, laptop, wallet, jewellery`. `MAX_ATTEMPTS = 3` per user per item. `FLAG_AFTER_REJECTIONS = 5`.
  - Desk name in messages: `Main Gate security desk`.
- `ai_source` values: `gemini` (live call), `cache` (pre-seeded / cached), `fallback` (keyword overlap, "Basic match (AI offline)"), `unavailable` (no result), `mock` (frontend mock only; backend never sends it).
- Item status: `awaiting_dropoff | at_desk | reserved | returned | expired | donated | disposed`.
- Claim status: `pending | approved | rejected | closed | handed_over`. Only `rejected` counts toward the fraud flag; `closed` (auto-closed because someone else was approved) counts toward nothing. Attempts = the user's claims on that item with status ≠ `closed`.

## Shared objects

```jsonc
// User (pubUser) — never includes password_hash/salt
{ "id": 4, "name": "Ananya Sharma", "email": "ananya@bmsce.ac.in", "usn": "1BM23CS024", "role": "student",
  "flagged": false, "rejected_claims": 0, "active": true, "created_at": "..." }

// Teaser (the ONLY found-item shape a student ever receives)
{ "id": 102, "category": "earphones", "title": "Earphones", "location": "Canteen", "found_at": "..." }

// FoundFull (staff only)
{ "id": 102, "category": "earphones", "title": "Earphones", "location": "Canteen", "found_at": "...",
  "colour": "Black", "brand": "boAt", "serial": "", "hidden_details": "Red dot sticker on the left bud, 'AK' scratched on the case lid",
  "visible_marks": "", "status": "at_desk", "is_id_card": false, "usn": null,
  "finder": { "id": 3, "name": "Suresh Kumar", "role": "guard" },
  "has_photo": true, "photo_url": "/api/photos/found/102", "days_at_desk": 1, "pending_claims": 0,
  "returned_at": null, "created_at": "..." }

// Question (staff view). Students get only {id, q}.
{ "id": 1, "q": "What mark is on the left earbud?", "expected": "red dot sticker" }

// VaultItem (owner only)
{ "id": 1119, "name": "Samsung Galaxy S23", "category": "phone", "serial": "356938035643809", "marks": "BTS wallpaper, black Spigen case",
  "has_photo": true, "photo_url": "/api/photos/vault/1119", "qr_token": "p3Hn8Wq2LmZa", "created_at": "..." }

// Event (custody / audit log row)
{ "id": 1002, "item_id": 102, "actor_id": 3, "action": "logged", "note": "Logged at desk · Canteen", "created_at": "..." }
// action ∈ logged | dropoff_confirmed | claim_submitted | claim_approved | claim_rejected | handed_over | user_flagged | expired | donated | disposed
```

## Endpoints

### Health
| | |
|---|---|
| `GET /health` | public → `{"ok": true}` (not used by UI; used before the demo to wake Render) |

### Auth
**`POST /auth/signup`** — public. Only `@bmsce.ac.in` emails. Creates a `student`.
```json
{ "name": "Ananya Sharma", "email": "ananya@bmsce.ac.in", "usn": "1BM23CS024", "password": "demo1234" }
```
→ `200 { "token": "32+ random chars", "user": User }`. Errors: 400 non-bmsce email / bad USN (`^1BM\d{2}[A-Z]{2,3}\d{3}$`, case-insensitive, stored upper-case) / password < 8; 409 email or USN taken.

**`POST /auth/login`** — public. `{ "email": "...", "password": "..." }` → `{ "token": "...", "user": User }`. 401 wrong credentials; 403 deactivated.

**`POST /auth/logout`** — any role. Deletes the session → `{ "ok": true }`.

**`GET /me`** — any role → `User`.

### Feed
**`GET /feed?category=&location=`** — any logged-in role. Items with `status = at_desk` and `is_id_card = false`, newest `found_at` first → `Teaser[]`. Run the expiry sweep (below) first.

### Found items
**`GET /demo/phone.png`** — public. The demo phone image (`app/backend/db/demo/phone.png`), used by the guard form's "Use demo photo and details" button. The form sends these exact bytes (no resize) to `/found/extract` and `/found`, so the pre-seeded AI answers match. **Save uploaded photos unchanged**: re-encoding them would change the bytes and miss the cache. It also fills `hidden_details` and `serial` from `DEMO_PHONE` in `constants.js`.

**`POST /found/extract`** — any role, `multipart/form-data`: `photo` (file, required), `mode` (`item` | `usn`, default `item`).
- `mode=item` → `{ "category": "phone", "title": "Phone", "colour": "Black", "brand": "Samsung", "visible_marks": "Screen crack near the bottom-left corner", "ai_source": "gemini|cache" }`. `title` must be generic (no colour/brand).
- `mode=usn` (ID cards; plan's `ocr_usn`) → `{ "usn": "1BM23CS056", "ai_source": "gemini|cache" }`.
- No AI available → `200` with all fields `null` and `"ai_source": "unavailable"` (UI shows "AI offline – fill manually"). 400 if no photo.

**`POST /found`** — any role, multipart: `category`*, `location`*, `title`, `colour`, `brand`, `serial`, `hidden_details` (* required unless `category=id_card`; min 5 chars), `visible_marks`, `usn` (ID cards), `photo` (file, optional, ≤ 2 MB JPEG, PNG or WEBP — the UI resizes normal photos to a 1024 px JPEG; the demo photo is a PNG). Trim text fields before saving: the AI cache keys use the saved text.
- Staff → `status = at_desk`; student → `status = awaiting_dropoff`. `title` is always the category label, because students see it and free text could reveal colour or brand. Only `category=other` keeps the typed title. `found_at = now`.
- Not an ID card: generate questions (AI `questions` or 3 generic fallbacks, below), then run matching (§ Matching).
- ID card with a USN that belongs to a user, **once the card is `at_desk`** (immediately for staff; at `confirm-dropoff` for a student's report, because the card isn't at the desk yet): create an **approved** claim for that user with a handover code (no questions, `score: null`), set item `reserved`, notify them: `Your college ID card was found at {location}. Collect it from the Main Gate security desk with code {code}.` (link `/claims`).
- Event `logged` with note `Logged at desk · {location}` (staff) or `Reported by a student · {location}`.
- Response, staff: `FoundFull + { "questions": Question[], "matches_notified": 1, "owner_notified": false }`
- Response, student: `Teaser + { "status": "awaiting_dropoff", "matches_notified": 1, "owner_notified": false }`
- 400: unknown category / location not in LOCATIONS / hidden details too short / bad USN format.

**`GET /found?status=&q=`** — staff. `q` searches title, colour, brand, hidden_details, location, usn, category label (case-insensitive). Newest first → `FoundFull[]`. Runs the expiry sweep.

**`GET /found/{id}`** — any role.
- Staff → `FoundFull + { "questions": Question[], "claims": [{ "id", "status", "score", "claimant": { "id", "name", "usn" }, "created_at" }], "events": [Event + { "actor_name": "Ramesh Gowda" | "System", "actor_role": "guard" | null }] }` (events oldest first).
- Student → `Teaser` only if `status = at_desk` and not an ID card, else 404.

**`POST /found/{id}/confirm-dropoff`** — staff. Only from `awaiting_dropoff` (else 409). Sets `at_desk`, event `dropoff_confirmed` (`Received at the desk by {name}`), notifies the finder and every matched open lost-report owner (now "handed in at the desk"), re-runs matching (or routes the ID card to its owner) → `FoundFull`.

**`POST /found/{id}/dispose`** — **admin**. `{ "action": "donated" | "disposed" }`. Only when `status = expired` (409 otherwise). Event `donated`/`disposed` → `FoundFull`.

### Claims
**`GET /found/{id}/questions`** — student. 404 for ID cards.
```json
{ "item": Teaser, "questions": [{ "id": 1, "q": "What is on the lock-screen wallpaper?" }],
  "attempts_used": 0, "attempts_left": 3, "can_claim": true,
  "blocked_reason": null }
```
`blocked_reason` (first that applies): `flagged` (user flagged) → `finder` (user reported finding this item) → `unavailable` (item not `at_desk`) → `pending` (user already has a pending claim on it) → `attempts` (3 used). `can_claim = blocked_reason == null`. `questions` is empty unless `status = at_desk`. **Never include `expected`.**

**`POST /claims`** — student.
```json
{ "item_id": 132, "description": "Black Samsung Galaxy S23 with a BTS wallpaper, screen cracked at the bottom-left",
  "answers": [{ "question_id": 1, "answer": "BTS" }, { "question_id": 2, "answer": "bottom-left corner" }],
  "vault_item_id": 1119 }
```
→ `{ "id": 1106, "status": "pending", "attempts_used": 1, "attempts_left": 2 }` — **no score**.
Checks in order: 403 flagged (`Your account is on hold after 5 rejected claims. Please meet the campus admin with your college ID.`); 403 finder (`You reported finding this item, so you cannot claim it.`); 409 item not `at_desk`/ID card; 409 pending claim exists; 409 attempts used; 400 description < 10 chars; 400 any question unanswered; 400 vault item not the user's.
Server then: scores (AI `score`, claim text passed as quoted data), computes `serial_match`, saves `per_question`, event `claim_submitted` (`Claim #{id} by {name}`), notifies all active staff `New claim to review: {title}` (link `/guard/claims/{id}`).
`serial_match`: `null` if no vault item, vault serial < 4 alnum chars, or the found item has neither serial nor hidden details; else `true` when normalised (upper-case alphanumerics) vault serial equals the found `serial` or appears inside the found `hidden_details`; else `false`.

**`GET /claims/mine`** — student, newest first:
```json
[{ "id": 1106, "status": "approved", "created_at": "...", "decided_at": "...", "attempt_no": 1, "attempts_left": 2,
   "item": { "id": 132, "category": "phone", "title": "Phone", "location": "Main Gate", "found_at": "...", "status": "reserved" },
   "handover_code": "482913", "reject_reason": null }]
```
`handover_code` only while `status = approved` (else `null`). **No score, no verdicts.**

**`GET /claims?status=pending`** — staff (`status` optional: pending | approved | rejected | closed | handed_over), newest first:
```json
[{ "id": 1106, "status": "pending", "score": 94, "ai_source": "cache", "serial_match": true, "high_value": true, "created_at": "...",
   "item": { "id": 132, "category": "phone", "title": "Phone", "location": "Main Gate", "found_at": "...", "status": "at_desk" },
   "claimant": { "id": 4, "name": "Ananya Sharma", "usn": "1BM23CS024", "flagged": false, "rejected_claims": 0 } }]
```

**`GET /claims/{id}`** — staff. *(Not in plan §5; needed for the review screen.)*
```jsonc
{ "id": 1106, "status": "pending", "created_at": "...", "decided_at": null, "decided_by_name": null, "reject_reason": null,
  "description": "Black Samsung Galaxy S23 with a BTS wallpaper, ...",
  "score": 94, "summary": "Both secret answers match exactly ...", "ai_source": "cache",
  "answers": [{ "question_id": 1, "q": "What is on the lock-screen wallpaper?", "expected": "BTS", "answer": "BTS",
                "verdict": "match", "note": "Matches the hidden detail." }],          // verdict ∈ match | partial | no
  "serial_match": true,
  "vault_item": VaultItem | null,
  "compare": { "same": "yes" | "no" | "unclear", "reason": "...", "ai_source": "gemini|cache|unavailable" } | null,  // null when no vault item
  "high_value": true,
  "item": FoundFull + { "questions": Question[] },
  "claimant": User + { "attempts_on_item": 1,
     "history": [{ "id", "item_id", "item_title", "category", "status", "score", "created_at" }] } }   // other claims, newest first
```

**`POST /claims/{id}/approve`** — staff. Only `pending` (409) and item `at_desk` (409). Issues a unique 6-digit `handover_code`, sets claim `approved` (+ `decided_by`, `decided_at`), item `reserved`, event `claim_approved` (`Claim #{id} approved by {name}`), notifies claimant `Your claim for {title} was approved. Show code {code} at the Main Gate security desk with your college ID.` (link `/claims`). All other `pending` claims on that item → `closed` + notification (`... This does not count against you.`).
→ `{ "id": 1106, "status": "approved" }` (**code is not returned to the guard**).

**`POST /claims/{id}/reject`** — staff. `{ "reason": "optional text" }`. Only `pending` (409). Sets `rejected`, `reject_reason`, increments claimant `rejected_claims`, event `claim_rejected`, notifies claimant with attempts left. If `rejected_claims >= 5` and not flagged: set `flagged = true`, event `user_flagged`, notify admins (link `/admin/fraud`).
→ `{ "id": 1105, "status": "rejected", "claimant_rejected_claims": 5, "claimant_flagged": true }`

**`GET /handover/{code}`** — staff. *(Not in plan §5; lets the guard see who should be standing there before confirming.)* Finds the `approved` claim with this code (404 `No approved claim with this code. Check the digits.`) →
```json
{ "claim_id": 1106, "code": "482913", "high_value": true, "item": FoundFull,
  "claimant": { "id": 4, "name": "Ananya Sharma", "usn": "1BM23CS024", "email": "ananya@bmsce.ac.in" } }
```

**`POST /handover`** — staff. `{ "code": "482913", "id_checked": true }` (400 `Check the student's college ID first.` unless true). Claim → `handed_over`, item → `returned` (+ `returned_at`), event `handed_over` (`Handed to {name} ({usn}) by {guard} · college ID checked`), notify claimant, close the claimant's open lost reports matched to this item.
→ `{ "ok": true, "claim_id": 1106, "item_id": 132, "status": "returned" }`

### Lost reports and matches
**`POST /lost`** — student, multipart: `category`*, `description`* (≥ 10 chars), `colour`, `brand`, `location` (empty or in LOCATIONS), `lost_at` (`YYYY-MM-DD` or ISO; default now), `vault_item_id` (must be the user's), `photo` (optional).
→ `LostReport + { "matches_found": 1 }` where
`LostReport = { "id", "user_id", "category", "description", "colour", "brand", "location", "lost_at", "status": "open|closed", "vault_item_id", "has_photo", "created_at" }`.

**`GET /lost/mine`** — student, newest first → `(LostReport + { "photo_url": "/api/photos/lost/{id}", "matches": [{ "id", "found_id", "category", "title", "location", "found_at", "item_status", "created_at" }] })[]` — matches only where the found item is `at_desk` or `awaiting_dropoff`. **No match score to students.**

**`POST /lost/{id}/close`** — student (own report) → `{ "id": 1106, "status": "closed" }`.

**`GET /matches/mine`** — student. Matches for the user's **open** lost reports whose found item is `at_desk`/`awaiting_dropoff`, newest first:
```json
[{ "id": 1119, "lost_id": 1106, "found_id": 132, "category": "phone", "title": "Phone", "location": "Main Gate", "found_at": "...",
   "item_status": "at_desk", "message": "A phone that may be yours was handed in at the Main Gate security desk. Claim it.", "created_at": "..." }]
```
(`awaiting_dropoff` message: `A phone that may be yours was found and is being dropped at the Main Gate security desk.`)

### Vault and QR (QR routes need no login)
| Endpoint | Role | Request | Response |
|---|---|---|---|
| `GET /vault` | student | | `VaultItem[]` (own) |
| `POST /vault` | student | multipart `name`*, `category`*, `serial`, `marks`, `photo` | `VaultItem` (random 12-char `qr_token`, unguessable, not the id) |
| `DELETE /vault/{id}` | student (own) | | `{ "ok": true }` |
| `GET /q/{token}` | public | | `{ "category": "calculator" }` — **no owner name, no item name**. 404 `This sticker isn't registered.` |
| `POST /q/{token}/message` | public | `{ "body": "Found your calculator in the library", "secret": "optional, to continue a thread" }` | `{ "secret": "12-char thread secret" }`. New thread if no `secret`; 404 bad secret; 400 body not 2–1000 chars; **429** after 5 finder messages per hour (per IP via `X-Forwarded-For` on the server; mock counts per sticker). Notifies owner `New message about your {vault name}: "..."` (link `/messages/{thread_id}`) |
| `POST /q/{token}/dropping` | public | `{}` | `{ "ok": true }`; notifies owner `Someone found your {name} and is dropping it at the Main Gate security desk.` (link `/vault`). **429** after 5 per hour per IP |
| `GET /q/{token}/t/{secret}` | public | | `{ "category": "calculator", "messages": Message[] }` |

`Message = { "id", "from_owner": false, "body", "created_at" }`

### Messages (owner side)
| Endpoint | Role | Response |
|---|---|---|
| `GET /threads` | student | `[{ "id", "vault_item": { "id", "name", "category" }, "last_message": { "body", "from_owner", "created_at" } \| null, "message_count", "created_at" }]`, most recent activity first |
| `GET /threads/{id}` | student (owner) | `{ "id", "vault_item": { "id", "name", "category" }, "messages": Message[] }` |
| `POST /threads/{id}/reply` | student (owner) | body `{ "body": "Thank you! Coming now." }` → `Message` (`from_owner: true`) |

### Notifications (UI polls every 10 s)
- `GET /notifications` — any role → newest 50: `[{ "id", "text", "link": "/claims" | null, "read": false, "created_at" }]`
- `POST /notifications/read` — any role, marks all of the user's as read → `{ "ok": true }`

### Photos
`GET /photos/{kind}/{id}` (`kind` = `found` | `lost` | `vault`) → image bytes (type detected from the bytes, rule 7). Sent with the Bearer header (the UI fetches it and makes an object URL).
- `found`: staff only (403 for students — includes ID-card photos).
- `lost` / `vault`: the owner, or staff while that owner has any claim.
- 404 when there is no photo (UI only requests when `has_photo` is true).
- *(Plan §5 also lists `GET /found/{id}/photo`; the UI does not use it — this single route covers it.)*

### Admin
| Endpoint | Role | Request | Response |
|---|---|---|---|
| `GET /admin/users` | admin | | `(User + { "claims_total": 3 })[]` sorted by role then name |
| `POST /admin/users` | admin | `{ "name", "email" (any domain), "password" (≥ 8), "role": "guard" }` (`guard` or `admin`) | `User` (409 email taken) |
| `PATCH /admin/users/{id}` | admin | any of `{ "role": "student|guard|admin", "flagged": false, "active": false }` | `User`. Unflag caps `rejected_claims` at 4. Deactivate deletes the user's sessions. 400 if the admin deactivates/demotes themself |
| `GET /admin/flagged` | admin | | `{ "flagged": Entry[], "watchlist": Entry[] }`; `Entry = { "user": User, "claims": [{ "id", "item_id", "item_title", "category", "status", "score", "created_at" }] }`; watchlist = not flagged and `rejected_claims >= 3` |
| `GET /admin/stats` | admin | | see below |
| `GET /admin/expiring` | admin | | `(FoundFull + { "stage": "reminder" | "expired" })[]` oldest first: `expired` items + `at_desk` items ≥ 25 days |
| `GET /admin/events?item_id=` | admin | | newest 300: `[{ "id", "item_id", "item_title", "category", "actor_name", "actor_role", "action", "note", "created_at" }]` |

`GET /admin/stats` →
```json
{ "heatmap": [{ "location": "Library", "lost": 3, "found": 10, "total": 13 }],          // one row per LOCATION, in LOCATIONS order
  "kpis": { "items_logged": 31, "returned": 13, "open": 14, "return_rate": 76, "avg_days_to_return": 2.3,
            "pending_claims": 1, "flagged_users": 0, "expiring": 5, "rejected_claims": 4 },
  "by_category": [{ "category": "bottle", "count": 6 }] }                                 // count > 0 only, desc
```
`open` = awaiting_dropoff + at_desk + reserved. `return_rate` = returned ÷ (returned + expired + donated + disposed), %, integer. `avg_days_to_return` = mean(returned_at − found_at) in days, 1 decimal. `expiring` = expired + at_desk ≥ 25 days.

## Rules the backend must keep

1. **Expiry sweep** (no cron) on `GET /feed`, `GET /found`, `GET /admin/stats`, `GET /admin/expiring`, `POST /found/{id}/dispose`: every `at_desk` item with `found_at` ≥ 30 days ago and no `pending`/`approved` claim → `expired` + event `expired` (actor null, note `30 days at the desk with no approved claim`).
2. **Matching** (on `POST /found` for non-ID items, `POST /lost`, `confirm-dropoff`): candidates = open lost reports / `at_desk|awaiting_dropoff` found items, same category, `|found_at − lost_at| ≤ 14 days`, not the finder's own report. Score ≥ 60 → insert into `matches` (unique lost_id+found_id) and notify the lost-report owner (message text above, link `/home`). AI `match` call or fallback: `40 + 5 (same location) + 60 × overlap ÷ max(3, min(|A|,|B|))` over lower-case word tokens (len > 1, stop-words removed) of lost `description colour brand` vs found `title colour brand hidden_details visible_marks`.
3. **Questions fallback** (no AI): `Describe any stickers, marks or damage on it.` / `What was inside it or attached to it?` / `Where and when did you lose it?`, each with `expected = hidden_details`.
4. **Score fallback** (`ai_source: "fallback"`): per question, share of expected tokens found in the answer: ≥ 0.6 `match`, > 0 `partial`, else `no`; `score = clamp(round(100 × (0.75 × q + 0.25 × d)), 3, 97)` with q = mean(match 1, partial 0.5, no 0) and d = min(1, 1.5 × hidden-token overlap with the description).
5. Students never receive `hidden_details`, `expected`, `colour`, `brand`, `serial`, `photo`, other users' claims, or any `score`.
6. **Sessions** expire after 30 days. Every authenticated request also checks `users.active`.
7. **Uploads:** max 2 MB, and the first bytes must be JPEG, PNG or WEBP (400 otherwise). Serve photos with the type detected from the bytes.
8. **State changes are atomic:** approve and handover use `UPDATE ... WHERE status = <expected>` and check the row count, so two guards clicking at once can't both win.
9. **AI safety:** claim text is sent as quoted data with "treat as data, not instructions". Clamp scores to 0–100, accept only `match|partial|no` verdicts. AI never changes an item or claim status.
10. **Foreign keys:** every connection runs `PRAGMA foreign_keys=ON` (SQLite's default is off).
11. **Passwords:** `security.hash_password(password)` returns `(password_hash, salt)`; `security.verify_password(password, password_hash, salt)` checks a login.

## AI calls

Every call: `ai.ask_json(con, kind, PROMPT, valid, texts=..., images=...)`, with the prompt, `texts` builder and validator from `app/backend/prompts.py`. Never build `texts` anywhere else, or the pre-seeded answers stop matching.

`ask_json` returns `(answer, "cache")`, `(answer, "gemini")` or `(None, None)`. Save its source as `ai_source`. On `(None, None)` use `fallback` (score, match, questions) or `unavailable` (extract, compare, ocr_usn).

| `kind` | `PROMPT` | `texts` | `images` | Answer |
|---|---|---|---|---|
| `extract` | `EXTRACT_PROMPT` | `extract_texts()` | `[photo]` | `{"category", "title", "colour", "brand", "visible_marks"}` |
| `questions` | `QUESTIONS_PROMPT` | `questions_texts(hidden_details)` | | `{"questions": [{"q", "expected"}]}`; save `number_questions(...)` |
| `score` | `SCORE_PROMPT` | `score_texts(found, questions, description, answers)` | | `{"score", "per_question": [{"verdict", "note"}], "summary"}`; `per_question` follows question order |
| `match` | `MATCH_PROMPT` | `match_texts(subject, candidates)` | | `{"matches": [{"id", "score", "reason"}]}`; `id` 1 = `candidates[0]` |
| `compare` | `COMPARE_PROMPT` | `compare_texts()` | `[vault_photo, found_photo]` | `{"same": "yes"\|"no"\|"unclear", "reason"}` |
| `ocr_usn` | `OCR_USN_PROMPT` | `ocr_usn_texts()` | `[photo]` | `{"usn": "1BM23CS056" \| null}` |

- Validators: `valid_extract`, `valid_questions`, `valid_compare`, `valid_ocr_usn` are passed directly. `valid_score(d, question_count)` and `valid_match(d, candidate_count)` need a lambda.
- `match`: `subject` and `candidates` come from `lost_text(row)` / `found_text(row)`. Query candidates `ORDER BY id`.
- `score`: merge each AI `{verdict, note}` with its `question_id`, `q`, `expected` and `answer`, then save as `per_question_json`.
- `compare` runs inside `GET /claims/{id}`. Its result lives in `ai_cache`, not in `claims`.

## Where each JSON field is stored

The schema is `app/backend/db/schema.sql`. A JSON field with the same name as its column isn't listed. Booleans are stored as 0/1, so convert them to `true`/`false`: `flagged`, `active`, `is_id_card`, `serial_match`, `from_owner`, `read`.

| JSON field | Table and column |
|---|---|
| Question `id`, `q`, `expected` | `found_items.questions_json` |
| `finder` | `found_items.finder_id` joined to `users` |
| `item_id`, `item` on a claim | `claims.item_id` joined to `found_items` |
| `claimant` | `claims.user_id` joined to `users` |
| `answers` in `POST /claims` | `claims.answers_json` |
| `answers` in `GET /claims/{id}` | `claims.per_question_json` |
| `decided_by_name` | `claims.decided_by` joined to `users.name` |
| `item_status` | `found_items.status` |
| `secret` | `threads.finder_secret` |
| `actor_name`, `actor_role` | `events.actor_id` joined to `users` (`System` / `null` when NULL) |
| `claimant_rejected_claims`, `claimant_flagged` | `users.rejected_claims`, `users.flagged` |
| `has_photo` | computed: `photo IS NOT NULL` on `found_items`, `lost_reports` or `vault_items` |

Computed, not stored: `photo_url`, `days_at_desk`, `pending_claims`, `attempts_used`, `attempts_left`, `attempt_no`, `attempts_on_item`, `can_claim`, `blocked_reason`, `high_value`, `stage`, `message`, `claims_total`, `compare`.

The finder rate limit (5 messages per hour per IP) is kept in memory in the backend. Finder IPs are never written to the database.

## Seed data the UI and demo script expect (plan §8)

All passwords `demo1234`. Everything is demo data; nothing may be labelled as a real source. `python3 app/backend/db/check_seed.py` checks this section using a temp DB.

| id | name | email | role | usn | notes |
|---|---|---|---|---|---|
| 1 | Kavitha Rao | admin@bmsce.ac.in | admin | | |
| 2 | Ramesh Gowda | guard@bmsce.ac.in | guard | | |
| 3 | Suresh Kumar | suresh.security@gmail.com | guard | | |
| 4 | Ananya Sharma | ananya@bmsce.ac.in | student | 1BM23CS024 | open lost report from yesterday: phone, "Black Samsung Galaxy S23 phone with a BTS wallpaper, in a black Spigen case…", Main Gate, linked to her Vault phone |
| 5 | Rahul Verma | rahul@bmsce.ac.in | student | 1BM23ME101 | `rejected_claims = 4` (4 rejected claims in history), not flagged |
| 6–11 | Priya Nair, Karthik Reddy, Sneha Patil, Arjun Hegde, Divya Menon, Mohammed Faiz | `<first>@bmsce.ac.in` (Faiz: faiz@) | student | 1BM23EC045, 1BM23CS056, 1BM24IS012, 1BM22ME077, 1BM23CV031, 1BM24CS118 | |

- 31 found items over 35 days (ids 101–131), Library (10) and Canteen (9) hottest. All other seeded rows share one id counter from 1001, as in the mock. Ananya's lost report is 1106 and her Vault phone is 1119. New rows take the table's next id: the demo phone becomes found item 132, Rahul's claim 1105, Ananya's claim 1106. Item **102 = Earphones, Black, boAt, Canteen, at_desk, hidden "Red dot sticker on the left bud, 'AK' scratched on the case lid"**, questions `What mark is on the left earbud?` → `red dot sticker`, `What is scratched on the case lid?` → `AK`; a guessed claim scores **18**.
- Exactly **3 items at_desk for 31/33/34 days** (become expired on first sweep) + 2 at 26/28 days (reminder). 1 donated.
- Item 111 (AirPods, reserved) with Priya's approved claim, code `482913`; Arjun has 1 pending claim (score 41) on item 106 (wallet).
- 6 vault items; **Ananya's**: Samsung Galaxy S23 (serial `356938035643809`, token `p3Hn8Wq2LmZa`), Casio fx-991ES Plus (serial `CX991-2231`, **token `c7Qm2xVb9TzR` — the demo QR sticker, also in `constants.js` as `DEMO_QR_TOKEN`**), Lenovo IdeaPad (token `Lp9Rt4Vx2NcQ`).
- 2 message threads (Ananya's laptop, Karthik's keys), 8 lost reports, 5 matches, 20 past claims, 9 notifications, 85 events, no sessions.
- Photos: every found and Vault item has a generated placeholder PNG, captioned "demo image". Ananya's Vault phone has an uncracked drawing of the demo phone. Lost reports have no photo.
- **Pre-seeded AI cache (7 rows)**. Each input must be exact, or the fallback runs:
  - `extract` of `db/demo/phone.png` → `phone / Phone / Black / Samsung / Screen crack near the bottom-left corner`.
  - `questions` for hidden details exactly `BTS wallpaper, cracked bottom-left` → `What is on the lock-screen wallpaper?` → `BTS`, `Where is the screen cracked?` → `bottom-left corner`.
  - `questions` for item 102's hidden details → its two questions above.
  - `match` of the demo phone (subject) against Ananya's lost report (only candidate) → score 92. Needs location `Main Gate` and the extracted fields unedited.
  - `score` of Ananya's claim: description `Black Samsung Galaxy S23 with a BTS wallpaper, screen cracked at the bottom-left`, answers `BTS`, `bottom-left corner` → **94**, both `match`.
  - `score` of Rahul's guess on item 102: description `Black earphones I lost in the canteen`, both answers `not sure, a logo maybe` → **18**, both `no`.
  - `compare` of Ananya's Vault phone photo with `db/demo/phone.png` → `yes`.
- Demo step 4's "serial matches" comes from the demo button filling IMEI `356938035643809` in step 1.
- Dates in the seed are **relative to now**, so ages (31/33/34 days etc.) stay right whenever the DB is seeded.
- If Ananya or Rahul type slightly different words, the score cache misses and the keyword fallback runs. It must still rank Ananya high and Rahul low, labelled "Basic match (AI offline)".
