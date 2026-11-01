# TraceBackAI

Campus lost and found where found items stay hidden, and you get one back only by proving it's yours.

An FSD course project at BMS College of Engineering. **All data is invented demo data:** the people, items, claims, USNs and statistics are made up, and the place names are placeholders.

## The problem

At BMSCE, lost items get posted in big department WhatsApp groups. Anyone can see the photo and say "that's mine", so false claims are common and nobody can check who the real owner is. Many items end up with security guards, and students who don't know about a website go straight to them.

## Screenshots

Guard reviewing a claim (the score shown is a pre-written demo answer, see Honest limits):

![Guard claim review showing a score of 94](../brief/screenshots/03-claim-review-94.png)

Student feed: only category, place and date, plus a match alert:

![Student feed with a match alert](../brief/screenshots/02-student-feed-alert.png)

Admin analytics with the campus heatmap (demo data, schematic map):

![Admin analytics and heatmap](../brief/screenshots/07-admin-heatmap.png)

## Features

- **Teaser feed:** students see category, short name, place and date. Never colour, brand, photo or hidden details.
- **Secret questions:** the finder's hidden details become questions. The claimant describes the item and answers them.
- **Claim score for the guard:** students never see it. A guard approves or rejects.
- **Claim limits:** 3 attempts per item per account. An account is flagged after 5 rejected claims.
- **Lost and found matching:** same category, within 14 days. The owner gets an alert.
- **Item Vault:** register valuables with a serial number. A matching serial shows as strong evidence to the guard.
- **QR stickers:** a stranger scans one and messages the owner with no login, and neither side sees a name.
- **ID-card routing:** a card logged with a USN goes straight to that student's account.
- **Handover:** a one-time 6-digit code plus a college ID check at the desk.
- **Custody log:** a timeline of what happened to each item and who did it.
- **Admin:** users, fraud panel, heatmap and numbers, 30-day expiry list, audit log.
- **Guard screens:** phone-first, with an English, Kannada and Hindi switch (translation is partial).

## Roles

| Role | Can do | How they get an account |
|---|---|---|
| Student | Report lost or found items, claim, Vault, messages | Signs up with an `@bmsce.ac.in` address |
| Guard | Log items, review claims, handover, inventory, ID cards | Created by an admin |
| Admin | Everything a guard can, plus users, fraud, analytics, expiry, audit | Created by an admin |
| Anonymous finder | Open a QR sticker page, message the owner | No login |

Roles are checked on the server for every protected route. Hiding a button in the UI is only for convenience.

## Architecture

- **Frontend:** React 18 + Vite + Tailwind. It calls the REST API and polls every 10 s for notifications and messages.
- **Backend:** FastAPI (Python), over 40 REST routes under `/api`. Try them at http://localhost:8000/api/docs. Login returns a random Bearer token, and passwords are hashed with salted PBKDF2.
- **Database:** SQLite, 12 tables, one file. Photos are stored in it. Schema: `backend/db/schema.sql`.
- **AI:** every call goes through `backend/ai.py`, in this order: saved answer, then Gemini, then an honest fallback. AI only suggests and never changes a claim or item status.

## How to run

You need Python 3.14 (the version tested) and Node with npm. Use two terminals, starting in this `app/` folder.

**Backend**

```bash
cd backend
python3.14 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --port 8000
```

`http://localhost:8000/health` should show `{"ok":true}`. The database is created and seeded on the first start.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. No `.env` file is needed: with none, the frontend uses the real backend on port 8000.

**Before a demo, reset the data** (run from `backend/`, after stopping the server). Dates in the seed are relative to when it ran, so an old database shows different numbers:

```bash
RESEED=1 .venv/bin/uvicorn main:app --port 8000
```

This wipes the database and everyone has to log in again. Don't leave `RESEED=1` on if you want to keep data.

**Optional**

- **Real AI:** see "Live AI" in `backend/README.md`. The app works without a key.
- **No server at all:** put `VITE_USE_MOCK=true` in `frontend/.env.local` and restart the frontend. This runs on an in-browser fake backend.
- **Port busy:** use `--port 8011` on the backend and set `VITE_API_URL=http://localhost:8011` in `frontend/.env.local`.

**Tests** (run from `backend/`, on a temp database, with no key):

```bash
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests
```

`db/check_seed.py` checks the seed on a temp database.

More detail: `backend/README.md` and `frontend/README.md`.

## Demo logins

All use the password `demo1234`. The login page has one-click buttons for them.

| Email | Who | Role |
|---|---|---|
| `admin@bmsce.ac.in` | Kavitha Rao | Admin |
| `guard@bmsce.ac.in` | Ramesh Gowda | Guard |
| `ananya@bmsce.ac.in` | Ananya Sharma | Student, lost her phone |
| `rahul@bmsce.ac.in` | Rahul Verma | Student, 4 rejected claims |

The demo gives scores of 94 and 18 only with the exact claim text in `frontend/README.md`.

## Honest limits

**AI**
- **Real Gemini has not been run yet.** The code for it exists, but it has never been called. Its accuracy is unknown, and so is whether prompt-injection defences hold against it.
- **The demo's AI answers are pre-written.** The scores of 94 and 18, the autofill and the photo check are 7 saved rows in `backend/db/seed.py`. The screen labels them "Saved answer (demo ones are pre-written)", because no AI produced them.
- **Other wording uses keyword counting,** labelled "Basic match (AI offline)". On new items it can be weak, and fallback matching can raise false alerts.
- **With a key set, data goes to Google's Gemini free tier,** which may use it to improve its models. That covers item photos, hidden details and claim text. With no key, nothing is sent to Gemini.

**Identity and security**
- **Sign-up doesn't prove anything.** No email is sent, so anyone can type any `@bmsce.ac.in` address and a valid-looking USN. A new account also gets fresh claim limits, and an account registered with someone's USN would receive their ID card alert.
- **The ID check is done by a person.** The tick box exists only in the browser, and the server doesn't verify it.
- **Known security shortcuts:** session tokens stored unhashed, no login rate limit, no password reset. Grep `# shortcut:` in `backend/` for the full list.

**Process**
- **An approved item stays reserved if it's never collected,** and an approval can't be undone.
- **Guards still decide.** A wrong approval is possible, and the custody log only records who made it.

**Not done or not tested**
- **Not deployed.** `render.yaml` and `frontend/vercel.json` exist but have not been used.
- **Tested only in Chrome,** with phone width emulated. No real phone, printed sticker or real user has been tried.
- **SQLite suits one small server.** It allows one writer at a time, and Render's free disk is wiped on restart.
- **Kannada and Hindi are partial,** and their accuracy hasn't been checked.
