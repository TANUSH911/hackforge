# IronPlate

**Snap an everyday meal, see its iron, get cheap local swaps, and get an honest nudge to a free Hb test. Kannada-first.**

Built in 24 hours for HealthHack Bengaluru (Problem 3: open innovation in community health). 57% of Indian women aged 15–49 are anaemic ([NFHS-5, 2019–21, Lok Sabha reply AU5023](https://eparlib.nic.in/bitstream/123456789/1932251/1/AU5023.pdf)), and many just call it being tired.

![The wow moment: a rice lunch at about 2.9 mg (Low); two cheap swaps take it to about 9.7 mg (Good)](../pitch/screenshots/3-wow-swaps.png)

<!-- Screenshot placeholder: replace with a 5-second GIF of the swap taps (red to green) once recorded. More screens in ../pitch/screenshots/ -->

## Features

- **Snap or pick a demo photo.** AI names the dishes, chosen only from a fixed list of 19 Karnataka dishes. Anything it can't count is listed as "Not counted".
- **The iron bar:** for example, "≈2.9 mg of the ~10 mg this meal should give · Low". Tap any dish to fix it.
- **Tea question:** if she had tea or coffee with the meal, a tip says to have it an hour before or after.
- **Cheap swaps,** ranked by the iron they add. Tap to preview: ragi mudde for rice (+5.0 mg) and a handful of roasted chana (+1.8 mg) give ≈9.7 mg · Good.
- **This week:** "6 of your last 7 meals were low in iron".
- **Hb check:** 3 one-tap questions lead to "Get a haemoglobin (Hb) test soon… free at government health centres. This app does not diagnose."
- **Nurse card:** a full-screen card in Kannada and English to show at the counter.
- **Built for her phone:** Kannada and English (one-tap toggle), large type, 56 px main buttons, and levels shown with colour plus words.
- **Every screen survives a refresh.** No blank screens: loading, error and "can't reach the server" states are all handled.

## Which part is AI

| Part | How it works |
|---|---|
| Naming the dishes in a photo | **AI.** Gemini (`gemini-3.5-flash-lite`) is limited to our dish list, and a validator checks every answer. |
| Iron per dish | **Data.** IFCT 2017 (NIN-ICMR) iron values with food code and page, plus our own recipe grams. |
| Meal target | **Rule.** ICMR-NIN 2020 RDA of 29 mg/day for adult women ÷ 3 meals ≈ 9.7 mg. |
| Swaps, tips, Hb nudge | **Plain rules** in `backend/main.py`. |

With no valid AI answer, nothing is invented: she picks her dishes by hand.

## Tech stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 4, Noto Sans Kannada
- **Backend:** FastAPI, SQLite, `google-genai`
- **Deploy config:** Render (backend, `render.yaml`) and Vercel (frontend). Not deployed yet.

## Run it (3 commands, from this folder)

```bash
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/uvicorn main:app --port 8011
cd frontend && npm install && cp .env.example .env.local && npm run dev     # in a second terminal, from app/
open http://localhost:5173
```

- **No API key needed.** The demo photos use saved answers. Check the backend at http://localhost:8011/health.
- **Optional:** to have real photos read live, put `GEMINI_API_KEY` in `backend/.env`.
- **Reset the demo:** use the "Reset demo" link in the app footer.
- **If `npm run dev` fails with EPERM:** run `node node_modules/vite/bin/vite.js --port 5191` instead.
- **More detail:** [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Honest notes: what is demo data

- **Savitha is a synthetic persona.** Her 6 seeded meals are invented. Both are labelled on screen.
- **The 3 demo photos are real Wikimedia Commons photos** (CC BY-SA 4.0), credited on screen and in [backend/db/demo/CREDITS.md](backend/db/demo/CREDITS.md).
- **The AI answers for the 3 demo photos are hand-written placeholders** (`"placeholder": true` in `backend/db/demo_ai_cache.json`). There was no Gemini key at build time. The app labels them "Saved demo answer", never "Gemini". Only a live call is labelled "AI: Gemini". To replace them with real answers, run `GEMINI_API_KEY=… .venv/bin/python db/dump_cache.py` in `backend/`.
- **Iron values are approximate.** IFCT values are per 100 g of raw ingredient. Recipe grams and portion sizes are our assumptions, and absorption is not modelled.
- **The app does not diagnose,** gives no supplement doses, and never tells the user she is anaemic.
- **No real patient data was used,** and no user testing was done.
- **IFCT 2017 licence:** it allows personal use with acknowledgment. A real product would need NIN's written permission.

## Deploy (free)

- **Backend on Render:** New → Blueprint → this repo, Blueprint path `hackathons/mock-02-health/app/render.yaml`. Add `GEMINI_API_KEY` in the dashboard.
- **Frontend on Vercel:** root `hackathons/mock-02-health/app/frontend`.
  - Set `VITE_API_URL` to the Render URL, without `/api`.
  - Set **`VITE_USE_MOCK=false`**.
- **Before judging:** the free Render server sleeps, so open `/health` 2 minutes before.
