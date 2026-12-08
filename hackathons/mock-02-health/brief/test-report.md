# Test report
Verdict: DEMO-READY (local, no API key; tester run 1, 2026-12-08)

Setup: backend `uvicorn main:app --port 8011`, no `GEMINI_API_KEY`, `DB_PATH` in a scratch temp dir, `RESEED=1`. Frontend Vite on 5191, `VITE_API_URL=http://localhost:8011`, `VITE_USE_MOCK=false`. `/health` → `{"ok":true,"ai":"demo-cache only","cache_rows":3}`.

How it was tested:
- A curl-style script ran 70 checks against every contract endpoint and error.
- Headless Chrome, driven over CDP against the real API, clicked through the demo: 68 checks plus 12 focused re-tests.
- A clean `git archive` clone was run from the README commands only.
- `selfcheck.py` and the seed self-check pass.

Note: a second tester run (backend 8012, frontend 5192) started in parallel at 21:39. Run 1 already made the two `Meal.jsx` fixes below, so don't redo them.

## Demo script walk-through (step → pass/fail)
All steps ran with **no API key**. Every demo meal says `ai_source: "cache"` and is labelled "Saved demo answer".

| # | Step (contract "Demo script numbers") | Result |
|---|---|---|
| 1 | Home: persona Savitha, 32, with the synthetic label. Honest chip. NFHS-5 57% card, cited. | PASS |
| 2 | Home: the "This week" strip shows 6 seeded meals (5 red, 1 ochre) and "5 of your last 6 meals were low in iron". | PASS |
| 3 | Pick "Lunch: rice meal". The result is meal id 7, matching the contract JSON field for field. | PASS |
| 4 | Chips: Rice ×1½, Sambar, Rasam, Dal ×½. "Not counted: beans palya, papad, cucumber raita, chutney powder, green chutney". | PASS |
| 5 | Bar: ≈2.9 mg "of the ~10 mg this meal should give" · 30% · Low. Photo credit shown. | PASS |
| 6 | Tea question → Yes. The tea tip appears above the vitamin C tip, with its source line. | PASS (double-click fixed, see below) |
| 7 | Swap cards, in order: ragi mudde +5.0, rasam → huruli saaru +2.2, roasted chana +1.8. | PASS |
| 8 | **WOW:** tap ragi and chana. The card shows "With your swaps ≈9.7 mg · Good · 100%" and "Was ≈2.9 → +6.8 mg from 2 swaps". The aria-live text matches. | PASS |
| 9 | Refresh with `?s=1,6`: still 9.7 Good. Untoggling chana gives 7.9 Fair. | PASS |
| 10 | "How we counted": IFCT codes and pages, grams, "Saved demo answer, confidence 90%", and the B001 note for chana. | PASS |
| 11 | This week: "6 of your last 7 meals were low in iron", 7 rows, "Synthetic demo week" label. | PASS |
| 12 | Hb check (tired + breathless): "Get a haemoglobin (Hb) test soon", 3 reasons, exact body copy, `?a=110`. | PASS |
| 13 | "Show this to the nurse": a full-screen card with all 4 lines in EN and KN. It survives a refresh, and Close returns to the Hb card. | PASS |
| 14 | Footer "Reset demo" returns Home with "5 of 6". The next meal is id 7 again. | PASS |
| 15 | Other demo photos via the API. `breakfast_idli`: 2.2 mg, 23%, low, tea true, swaps 5 (+2.7) and 6 (+1.8). `ragi_mudde`: 11.1 mg, 114%, good. | PASS |
| 16 | Kannada (the default language) on the meal and wow screens: ಒಳ್ಳೆಯದು, ಉಳಿಸಿದ ಡೆಮೊ ಉತ್ತರ. | PASS |

## Bugs fixed (file, what, why)

**1. `app/frontend/src/Meal.jsx`, `SwapCard` (major, demo risk).**
- **Problem:** a double-click on tea "Yes" turned on the ragi swap. Once the tea card disappears, the second click lands on the swap card that slides up under the cursor (`?s=1`). When the presenter then taps ragi as scripted, it turns OFF, and the wow shows ≈4.7 mg Low instead of 9.7 Good.
- **Fix:** swap cards ignore the 2nd click of a double-click: `onClick={e => e.detail < 2 && onClick()}`.
- **Re-tested:**
  - A double-click on Yes leaves the swaps untouched.
  - A double-click on a swap card leaves it ON.
  - Single taps on ragi and chana give 9.7 Good.
  - Keyboard Enter still toggles a swap.

**2. `app/frontend/src/Meal.jsx`, `IronCard` (minor).**
- **Problem:** at 360 px the big number plus the "ಒಳ್ಳೆಯದು · Good" pill overflowed the card by 7 px, so the page scrolled sideways on small phones.
- **Fix:** `flex` → `flex flex-wrap … gap-x-3`, so the pill wraps under the number.
- **Re-tested:** no overflow at 360 px in English or Kannada on Home, Meal and Week. The 400 px laptop phone frame is unchanged.

## Open bugs (severity: blocker / major / minor, how to reproduce)

**Blockers:** none.

**Minor: a build with no env vars runs in mock mode.**
- **Cause:** `api.js` uses `VITE_USE_MOCK ?? 'true'`.
- **Repro:** run `npm run build` with no `.env.local`. The "Mock mode: no server, demo data" chip appears.
- **Impact:** the chip is honest, but a Vercel deploy that forgets `VITE_USE_MOCK=false` would show mock data to judges.
- **Owner:** orchestrator. Set the env var on Vercel (the README says so), or have the frontend flip the default.

**Minor: double-clicking a sheet's footer button triggers what lies beneath.**
- **Repro:** on a meal, open "+ Add dish", pick a dish, then double-click "Done" (or "Save" in a chip sheet).
- **Impact:** the 2nd click lands on whatever is under the closed sheet, for example it opens a chip or "How we counted". It is harmless and not in the 2-minute script.

**Minor: one 404 message differs from the contract.**
- **Repro:** `GET /api/demo-photos/..%2Fx.jpg`.
- **Impact:** it returns FastAPI's `404 {"detail":"Not Found"}` instead of "Unknown demo photo.". It is still a 404 and no path is built, so it is safe.

**Risk, not a bug: the AI cache is placeholder data.**
- The 3 saved AI answers are hand-written placeholders (`"placeholder": true`), and the UI honestly says "Saved demo answer".
- After a real `dump_cache.py` run, re-check that `lunch_rice` still gives Rice ×1.5. Otherwise ragi plus chana only reaches 7.9 Fair.

## Judge-proofing checklist (each item pass/fail)

- PASS: Fresh start. Temp DB reseeded, backend and frontend started with mock off, `/health` answers.
- PASS: Contract. 69 of 70 checks match on fields, ordering, status codes and exact error messages, including 413, 415, 422 and 404. The 1 difference is the encoded-slash 404 above.
- PASS: Cross-check of the halves. All 7 API paths, about 60 response fields and both env vars (`VITE_API_URL`, `VITE_USE_MOCK`) used by the frontend exist in the backend and the contract.
- PASS: The demo wows with no API key: cache hits, honest label.
- PASS: Wrong Gemini key. An upload falls back to the manual picker in 1.7 s, then instantly during the 60 s cool-off. Demo photos still come from the cache.
- PASS: Empty input. No file, an empty file, an empty demo key or no body each give a friendly 422 or 415.
- PASS: Huge file.
  - An 18.9 MB, 6000 px JPEG sent through Snap is downscaled in the browser and stored at under 1 MB. The manual picker opens, and the picked dishes save as "Picked by hand".
  - A direct 5 MB POST gives 413.
- PASS: Wrong file type.
  - A `.txt` sent through Snap shows "Could not read that photo. Try a JPEG or PNG."
  - A direct `.txt` or `.gif` POST gives 415.
- PASS: Double-click.
  - On a demo photo it creates exactly 1 meal.
  - On tea Yes it is fixed (see above).
  - It is also safe on swap cards and on Hb "Check".
- PASS: Refresh mid-flow. The meal (`?s=1,6`) and the week (`?a=110&nurse=1`) keep their state.
- PASS: Backend down.
  - Home, Meal, Week, a demo-photo tap and a PUT all show "Can't reach the server. Check your connection and try again." with "Try again".
  - There are no blank screens, and a PUT works again once the backend is back.
- PASS: An unknown meal URL shows "Meal not found." with Back.
- PASS: Unexpected server error. It returns JSON `500 {"detail": "Something went wrong on the server. Try again."}` with the CORS header and no stack trace.
- PASS: Slow network (1.5–2 s RTT, 200 KB/s). "Reading your plate…" shows, and the meal renders about 6 s after the tap.
- PASS: Honest labels.
  - "Saved demo answer" appears, never "Gemini".
  - The synthetic persona and synthetic week are labelled.
  - Photo credits show on the tray and the meal photo.
  - The footer says "This app does not diagnose".
- PASS: Copy audit. "anaemic" and "you have" appear only in the cited NFHS-5 hook stat, in the UI and in every API response.
- PASS: 360 px layout, English and Kannada (after fix 2).
- PASS: No uncaught JS errors or alerts across the whole browser run.
- PASS: `npm run build`, before and after the fixes.
- PASS: Clean clone. The README commands alone give `/health` OK, `lunch_rice` 2.9 mg Low with swaps 1, 4 and 6, and selfcheck OK.
- PASS: No secrets or `.env` committed. Only the `.env.example` files are tracked.
- PASS: No stray files in `app/`. Only the gitignored `.venv`, `node_modules` and `dist` exist. All test DBs were in a scratch dir, and `db/app.db` does not exist, so the first boot seeds a clean one.
- NOT TESTED:
  - The deployed Render and Vercel URLs and the cold start (nothing is deployed yet)
  - A real phone camera, Safari and VoiceOver
  - Live Gemini with a real key
  - A native-speaker check of the Kannada copy
