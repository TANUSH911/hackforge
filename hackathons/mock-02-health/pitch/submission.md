# IronPlate: submission text (Devpost style)

**Before you submit (1 hour early):**
- [ ] GitHub link
- [ ] 3-minute video link
- [ ] Live URL (or remove that line)
- [ ] 6-slide deck
- [ ] Screenshots, wow screen first: `screenshots/3-wow-swaps.png`, `2-meal-before.png`, `5-hb-check.png`, `4-nurse-card.png`, `1-home-laptop.png`
- [ ] If `db/dump_cache.py` has run with a real key, swap each `[NOW]` line for its `[AFTER DUMP]` line. Otherwise delete the `[AFTER DUMP]` lines.

---

**Name:** IronPlate

**Tagline (51 chars):** Just tired? Snap your plate, find cheap iron swaps.

**Tracks:**
- Open innovation in community health
- Most accessible design
- Best use of Generative AI: enter only after a real Gemini run. Until then, the honest pitch for it is weak.

**Links:**
- GitHub: `[link]`
- Video (3 min): `[link]`
- Live: `[link, or "runs locally, see README"]`

## Inspiration

57% of Indian women aged 15–49 are anaemic (NFHS-5, 2019–21). The everyday symptom, feeling tired, is easy to call normal. We wanted something for a woman like Savitha, our synthetic persona: a 32-year-old tailor at a garment unit in Peenya, Bengaluru. She eats rice, sambar and rasam for lunch, drinks chai with it, and would never open a calorie app. What if a photo of that lunch could show the iron gap, the cheapest fix already in her kitchen, and when it's worth getting a free Hb test?

## What it does

- **Snap a meal** (or pick a demo photo). AI names the dishes on the plate, choosing only from a fixed list of 19 everyday Karnataka dishes. Anything it can't count is listed as "Not counted".
- **See the iron:** for example, "≈2.9 mg of the ~10 mg this meal should give · Low". Every dish is a chip she can tap to fix.
- **One question:** tea or coffee with the meal? If yes, a tip says to have it an hour before or after, not with the meal (ICMR-NIN Dietary Guidelines 2024).
- **Cheap swaps,** ranked by the iron they add. Tap to try them: swap rice for ragi mudde (+5.0 mg), add a handful of roasted chana (+1.8 mg). The bar goes from red to green: ≈9.7 mg · Good.
- **This week:** "6 of your last 7 meals were low in iron".
- **Three one-tap questions** (tired, breathless on stairs, heavy periods) lead to an honest nudge: "Get a haemoglobin (Hb) test soon… Hb tests are free at government health centres. This app does not diagnose."
- **Show this to the nurse:** a full-screen card in Kannada and English with what she's asking for and why.
- **Kannada-first,** with English underneath. One tap flips the whole app.

## How we built it

- **Frontend:** React 18, Vite 6 and Tailwind CSS 4.
  - A mobile-first phone frame.
  - Noto Sans Kannada.
  - Each screen has its own URL, so a refresh keeps your place, including the swaps you've tapped.
  - Photos are shrunk in the browser (1024 px JPEG) before upload.
- **Backend:** FastAPI and SQLite, with 11 endpoints that follow a written API contract.
- **AI:** Gemini (`gemini-3.5-flash-lite`) gets the photo plus our JSON dish list, and must reply in a fixed JSON shape.
  - A validator rejects any unknown dish id, any serving that isn't a 0.5 step, and any malformed answer.
  - Answers are cached by a SHA-256 hash of the photo bytes plus the dish list.
  - If there is no valid answer, nothing is invented: she picks her dishes by hand.
- **Data:**
  - 33 iron values hand-entered from IFCT 2017 (NIN-ICMR), each with its food code and page number.
  - Home recipes written in grams.
  - The target is the ICMR-NIN 2020 RDA of 29 mg/day for adult women, divided by 3 meals (≈9.7 mg).
- **Rules, not AI:** the iron maths, swap ranking, the tea and vitamin C tips, and the Hb nudge.
- **Honest labels:**
  - A saved answer shows "Saved demo answer". Only a live call shows "AI: Gemini".
  - The persona and her week are labelled synthetic.
  - Every photo is credited (Wikimedia Commons, CC BY-SA 4.0).

## Challenges we ran into

- **[NOW]** We had no Gemini key at build time. The three demo answers are hand-written placeholders, and the app labels them "Saved demo answer", never as Gemini output. The live Gemini path is built and fails over safely, but it hasn't been run against the real API yet.
- **[AFTER DUMP]** Our first Gemini answers came from a script that only replaces the saved answers if all three photos succeed. We then re-checked that the demo numbers still hold.
- IFCT 2017 has no roasted Bengal gram, so roasted chana uses the raw Bengal gram dal value (B001). The app says so in "How we counted".
- One swap rule (ellu unde, a fixed +2.7 mg) always outranked roasted chana and pushed it out of the top 3, so we replaced it.
- We found no free-licensed photo of the exact meal we imagined, so the demo uses real, credited home and darshini meal photos.
- A double-click on "Yes" for tea used to toggle the swap card that slid in under the cursor. It's fixed now.

## Accomplishments we're proud of

- **The whole demo works with no API key and no Wi-Fi.** It never pretends a saved answer came from the AI.
- **Every iron number traces back** to an IFCT 2017 food code and page.
- **The app never says "you're anaemic".** It only says "may be low" and points to a blood test.
- **Testing:**
  - 69 of 70 API contract checks pass. The one difference is a harmless 404 message.
  - A scripted browser run covered the full demo, including backend-down, huge-photo, wrong-file and refresh cases.
  - The layout was checked at 360 px in Kannada and in English.

## What we learned

- **Keep the AI's job small.** Ask the model to name dishes from a list, and let code do the maths. That makes it checkable and makes "what part is AI?" easy to answer.
- **Honest labels cost nothing.** They are the first thing a health judge asks about.
- **Kannada text needs room.** Labels run longer and wrap differently, so the layout has to be tested in both languages.

## What's next

1. **Real-photo accuracy check.** Run 20+ real home lunch photos through Gemini, compare against what was actually on the plate, and have a nutritionist review the recipe grams.
2. **Pilot at a garment-unit health desk.** The one number we'd measure is how many women go for an Hb test within 2 weeks.
3. **Kannada voice** for low-literacy users, and a native-speaker review of all copy.
4. **More dishes** (dinner, other regions), each one an IFCT-cited recipe.
5. **Permission.** A real product needs NIN's written permission to use IFCT data.

## Built with

react · vite · tailwindcss · javascript · python · fastapi · sqlite · google-gemini-api · uvicorn · noto-sans-kannada · ifct-2017 · render (config ready) · vercel (config ready)

## Data and honesty notes

- **Synthetic:** Savitha and her 6 seeded meals.
- **Real:**
  - IFCT 2017 iron values
  - the ICMR-NIN RDA
  - the NFHS-5 statistic ([Lok Sabha reply AU5023](https://eparlib.nic.in/bitstream/123456789/1932251/1/AU5023.pdf))
  - three Wikimedia Commons photos (credits in `app/backend/db/demo/CREDITS.md`)
- **Our assumptions:** recipe grams per serving and portion sizes. All iron values are approximate.
- **[NOW]** The demo's AI answers are hand-written placeholders, labelled "Saved demo answer".
- **Not done:** no real patient data was used, and no user testing was done.
