# Plan: HealthHack Bengaluru (mock-02-health): IronPlate

Times come from `brief/clock.md`:

| Checkpoint | Time (IST) |
|---|---|
| Start | Sat 6 Dec 2026, 20:26 |
| Skeleton deployed | Sun 02:26 |
| All must-haves | Sun 12:26 |
| Feature freeze | Sun 16:26 |
| Submit | Sun 19:26 |
| Deadline | Sun 20:26 |

Compete mode. Built on `templates/fullstack/`. Problem statement 3 (open innovation in community health).

## 1. Ideas (everyday health problems almost everyone has and ignores)

The user rejected Nenapu, SariMaathre and the pill card. Each of the three ideas below needs no recorded voice, and its demo works with no API key.

### A. HeadsUp: "your painkillers are keeping count"
- **Problem:** recurring headaches, handled with a pharmacy tablet and never looked into. **63.9%** of adults in urban and rural Bengaluru had a headache in the past year, and 3.0% had headache on 15+ days a month. About 40% of those cases were medication-overuse headache ([Kulkarni 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4510104)).
- **Idea:** log a headache in 5 seconds (tap, typed line or strip photo). Gemini reads the brand, and the Indian Medicine Dataset gives the composition. Code counts painkiller days against the ICHD-3 limits: 15 days a month for simple painkillers, 10 for combination pills ([ICHD-3 table](https://pmc.ncbi.nlm.nih.gov/articles/PMC4959634/table/table1-2042098616653390)).
- **Wow:** the judge logs "took a Saridon" and the counter hits 10 of 10, with a warning to see a doctor.

### B. IronPlate: "just tired" is often low iron (the user's pick)
- **Problem:** constant tiredness, brushed off as normal. **57.0%** of Indian women aged 15–49 are anaemic in NFHS-5 ([Lok Sabha reply AU5023](https://eparlib.nic.in/bitstream/123456789/1932251/1/AU5023.pdf)). The newer ICMR-NIN SAMPADA survey says 55.9% ([ThePrint](https://theprint.in/health/anaemia-incidence-lower-finds-icmr-survey-but-over-half-of-indias-women-still-affected/3107564/)).
- **Idea:** photograph an ordinary meal. Gemini names the dishes, code works out the iron from hand-entered IFCT 2017 values, then the app offers cheap local swaps and an honest "get an Hb test" nudge.
- **Wow:** two taps on cheap swaps (rice to ragi mudde, plus a handful of roasted chana) take the iron bar from red to green.
- **How the earlier weak spots are handled:**
  - The story is swaps plus the test nudge, not calorie counting.
  - Iron values are hand-entered from the official NIN PDF, not the AGPL GitHub data.

### C. BlinkBreak: screens make you stop blinking
- **Problem:** eye strain from screens. **50.23%** of 217 children had digital eye strain during online classes ([Mohan 2021](https://pubmed.ncbi.nlm.nih.gov/33323599/)).
- **Idea:** an on-device webcam blink counter (MediaPipe) that triggers 20-20-20 breaks.
- **Wow:** a judge watches their own blink rate fall live.

| Idea | Criteria fit | Wow | Feasible in 20h | Demo-able | Total |
|---|---|---|---|---|---|
| A HeadsUp | 5 | 4 | 4 | 5 | 18 |
| **B IronPlate (user's pick)** | 4 | 4 | 4 | 5 | **17** |
| C BlinkBreak | 3 | 5 | 3 | 3 | 14 |

**Decision:** the planner recommended A, and the user picked **B. IronPlate is the approved idea**, and everything below is for it. B's innovation score rises if the swap step carries the demo, so the plan is built around that.

## 2. Demo story (2 minutes; the 3-minute video adds "how we counted" and the manual fallback)

Laptop on stage, Chrome. The app is mobile-first and shown in a phone frame centred on the screen. A top chip says "Synthetic persona · demo photos (credited) · iron values approximate, from IFCT 2017". Every label shows Kannada large with English small underneath (or the reverse, using the language toggle).

- **0:00–0:15 Hook.**
  - Say: "57% of Indian women aged 15 to 49 are anaemic, per NFHS-5. Most never get tested. They just call it 'being tired'."
  - Show the persona card: **Savitha, 32, tailor at a garment unit in Peenya (synthetic persona)**. Lunch is a tiffin of rice, sambar and palya, with chai at the tea break.
- **0:15–0:30 Snap.**
  - Tap the big **ಊಟದ ಫೋಟೋ / Snap your meal** button, then pick the demo photo "Lunch: rice meal" (credited, free-licensed).
  - About 2 seconds later the photo shows labelled chips: "Rice · 1½ cups", "Sambar · 1 bowl", "Cabbage palya · ½ cup". Each chip can be tapped to fix it.
  - The iron bar appears: **"≈2 mg of the ~10 mg this meal should give. Low."**
  - The exact numbers come from the seed and the real cached Gemini answer.
- **0:30–0:55 THE WOW: cheap swaps, not calories.**
  - One question card: "ಊಟದ ಜೊತೆ ಟೀ/ಕಾಫಿ? Tea or coffee with this meal?" Tap **Yes**.
  - Three swap cards follow, ranked by extra iron, each with an approximate cost note:
    - "Rice → Ragi mudde: costs about the same, +≈3 mg"
    - "Add a handful of roasted chana (hurigadale): a few rupees, +≈1.5 mg"
    - "Cabbage palya → Soppu palya: +≈2 mg"
  - Tap the first two. The bar animates from red to green: **"≈6–7 mg. Good."**
  - Two tip cards appear:
    - "Have your chai 1 hour after lunch, not with it. Tea blocks iron (ICMR-NIN guidelines, 2024)."
    - "Squeeze lemon on your food. Vitamin C helps your body take in iron."
  - Line: "IronPlate never counts a calorie. It finds the cheapest iron already in a Karnataka kitchen."
- **0:55–1:25 The honest nudge.**
  - Tap **This week**: "5 of your last 7 meals were low in iron" (seeded synthetic week plus today).
  - Three one-tap questions: tired most days? breathless on stairs? heavy periods? Savitha taps Yes on two.
  - A card appears: **"Your meals may be low in iron. Tiredness has many causes. Only a blood test can tell. Get a haemoglobin (Hb) test: it is free at government health centres."**
  - A **Show this to the nurse** button opens a full-screen bilingual card ("Asking for: Hb test. Why: …").
  - Line: "We never tell her she's anaemic. We get her to the test."
- **1:25–1:45 Is it real?**
  - Tap **How we counted**. It shows the dishes Gemini named (with confidence), the grams of each ingredient assumed, and the IFCT 2017 iron value per 100 g.
  - Line: "AI only names the food. The iron numbers come from India's national food tables. If the AI is wrong, she taps to fix it."
- **1:45–2:00 Impact.**
  - Line: "Savitha didn't count a calorie. She swapped rice for ragi, added a few rupees of chana, moved her chai, and asked for a free Hb test. IronPlate: cheap swaps, honest nudges."

## 3. Scope

**Must-have (the demo breaks without it)**
1. **Seed data:**
   - about 30 IFCT 2017 foods (hand-entered from the PDF, with code and page)
   - 19 dishes with recipe grams
   - 8 swap rules
   - the persona Savitha (synthetic) with 6 seeded meals
   - 3 demo photos with credits
   - the real cached Gemini answers for those photos
2. **`POST /meals`** (a photo upload or a demo photo key). Gemini names the dishes, but only from our dish list. Code then computes iron, the meal target, the level, ranked swaps and tips, and saves the meal.
3. **`PUT /meals/{id}`**: fix dishes or servings and answer the tea question, then recompute. This is the human-confirm step and the manual fallback when the AI is down.
4. **`GET /meals/{id}`** (refresh-safe URL), `GET /dishes` and `GET /demo-photos`.
5. **`GET /persons/1/week`** (last 7 meals, low count) and **`POST /persons/1/hb-check`** (3 answers lead to the nudge card plus the nurse card; fixed copy, no diagnosis).
6. **Frontend screens:**
   - Home: persona, Snap button, demo-photo tray, mini week strip.
   - Meal result:
     - photo with dish chips
     - iron bar
     - tea question
     - swap cards that move the bar
     - tips
     - How we counted
     - dish picker for fixes
   - Week + Hb check + nurse card.
7. Bilingual Kannada/English labels with a primary-language toggle. Honest labels everywhere: synthetic, approximate, credits, "This app does not diagnose".
8. Browser-side downscale of uploads (canvas, longest side 1024 px, JPEG), so real phone photos stay small.
9. Deployed: backend on Render, frontend on Vercel.

**Nice-to-have (only after h16 passes, in this order)**
1. "Share with family/nurse" for the nurse card, using a `https://wa.me/?text=` link (20 min).
2. Small pictures on the swap cards: ragi mudde, hurigadale and soppu. Use free-licensed images with credits, or skip (1 h).
3. A 7-dot week strip on Home that colours each meal by level (30 min).

**Cut**
- Calories and macros.
- Any nutrient other than iron, apart from the vitamin C tip.
- Absorption modelling.
- Supplement or IFA dosing advice.
- Symptom scoring or anything that sounds like a diagnosis.
- A map or list of health centres.
- Login and multiple users (person 1 is hard-coded).
- Voice/TTS.
- Hindi.
- Barcode scanning.
- Push reminders.
- A second persona.

## 4. Stack

The template stack with **no new dependencies**, and `ai.py` unchanged (it already sends images):
- **Frontend:** React 18 + Vite 6 + Tailwind 4, deployed on Vercel Hobby.
  - Fonts: Noto Sans Kannada (Google Fonts `<link>`) with the fallback `'Noto Sans Kannada','Kannada Sangam MN',sans-serif`.
  - **Design guide:** `references/design-md/oura/DESIGN.md`. It is a warm-paper wellness system with cream canvas `#f7f1e8`, ink `#1c1b1a`, earth tones (clay, ochre, forest, sage), a single action blue `#2a72de`, and photo-led layouts, which suits food photos.
  - Overrides for accessibility:
    - Body text ≥ 18 px in the sans (the serif is for headlines only).
    - Tap targets ≥ 56 px.
    - Bar states use colour **and** a text label:
      - low: red `#B3261E`, "Low / ಕಡಿಮೆ"
      - fair: ochre `#bc924c` with ink text, "Fair / ಪರವಾಗಿಲ್ಲ"
      - good: forest `#224228`, "Good / ಒಳ್ಳೆಯದು"
- **Image downscale:** browser canvas `toBlob('image/jpeg', 0.85)` with no library. Demo photos are resized once on the Mac with the built-in `sips -Z 1024 in.jpg --out out.jpg`.
- **Backend:** FastAPI + stdlib `sqlite3` on a Render free web service. `RESEED=1` rebuilds the demo state on every boot.
- **AI:** Gemini `gemini-3.5-flash-lite` (stable, image input, free tier listed as free of charge), through the template's `ai.ask_json` (cache, then Gemini, then None).
- **Data:** iron values hand-entered from **IFCT 2017** (Longvah et al., NIN-ICMR) at [nin.res.in/ebooks/IFCT2017.pdf](https://nin.res.in/ebooks/IFCT2017.pdf). The PDF stays **out of the repo**: its copyright page allows reproduction for personal use with acknowledgment. Only the 30 cited values are committed.

No deviation from the template.

## 5. Architecture

```
 Phone / laptop browser (React, Vercel)
   Home -> Snap (camera or demo tray) -> downscale 1024px -> POST /api/meals
   Meal result <-> PUT /api/meals/{id} (fix items, tea answer)
   Week -> POST /api/persons/1/hb-check -> nurse card
            |
            v
 FastAPI (Render) /api
   meals:  photo -> ai.ask_json("identify", dish list + image) -> items
           items -> iron (IFCT 2017 values x recipe grams) -> level, swaps, tips   [all code]
   week / hb-check: rules in code, fixed copy, no diagnosis
            |                                   |
            v                                   v
   SQLite (reseeded on boot)            Gemini 3.5 Flash-Lite
   foods, dishes, recipes, swaps,       (image in, JSON out; never sees
   meals, ai_cache (demo answers)        health data, only the plate)
```

**Constants (`main.py`)**
- `PERSON_ID = 1`.
- `RDA_IRON_MG = 29`: ICMR-NIN 2020 RDA for adult women. Confirm it at h0 in the NIN short report. If that report shows a different number, change only this constant.
- `MEAL_TARGET_MG = round(RDA_IRON_MG / 3, 1)`, which is 9.7. Shown as "~10 mg this meal should give".
- `level(pct)`: `low` if pct < 50, `fair` if pct < 90, else `good`.
- `SWAP_MIN_GAIN_MG = 1.0`. Show at most 3 swaps.
- `SOURCE_NOTE_EN = "Iron values are approximate, from IFCT 2017 (NIN-ICMR) and standard home recipes."`
- `SOURCE_NOTE_KN = "ಅಂದಾಜು ಮೌಲ್ಯಗಳು, IFCT 2017 (NIN-ICMR) ಮತ್ತು ಸಾಮಾನ್ಯ ಮನೆ ಅಡುಗೆ ಆಧಾರಿತ."`

### Shapes

**`DishOut`**: `{id, name_en, name_kn, serving_en, serving_kn, kind, iron_mg, ingredients: [{food_id, name_en, grams, iron_mg_per_100g, ifct_code, ifct_page}]}`

Here `iron_mg` is per serving, computed as `sum(grams / 100 * iron_mg_per_100g)` and rounded to 1 decimal.

**`MealOut`**:
```
{
  "id", "person_id", "created_at", "meal_type", "photo_url",
  "items": [{"dish_id", "name_en", "name_kn", "servings", "serving_en", "serving_kn",
             "iron_mg", "confidence"}],
  "unknown": [str],
  "had_tea_coffee": true | false | null,
  "iron_mg", "target_mg", "pct", "level",
  "swaps": [{"id", "kind", "from_dish_id", "to_dish_id", "title_en", "title_kn",
             "cost_note_en", "cost_note_kn", "gain_mg"}],
  "tips": [{"key": "tea"|"vitc", "text_en", "text_kn", "source"}],
  "ai_source": "cache"|"gemini"|"unavailable"|"manual",
  "confirmed": bool,
  "source_note_en", "source_note_kn"
}
```

Field notes:
- `items[].iron_mg` is for the given servings. `items[].confidence` is a float, or null for items added or edited by hand.
- `unknown` lists dishes seen in the photo but not counted.
- `level` is `low`, `fair` or `good`.
- `swaps` is ranked by `gain_mg` descending, with at most 3 entries.

### Endpoints (base `/api`)

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/health` (also at root) | none | `{"ok": true, "ai": "on"\|"demo-cache only", "cache_rows": int}` |
| GET | `/dishes` | none | `[DishOut]` ordered by kind, then name |
| GET | `/demo-photos` | none | `[{"key", "title_en", "title_kn", "author", "licence", "source_url", "url": "/api/demo-photos/{key}.jpg"}]` |
| GET | `/demo-photos/{key}.jpg` | key in the allowlist | `image/jpeg` from `backend/demo_photos/{key}.jpg`; 404 otherwise |
| POST | `/meals` | Multipart, exactly one of `photo` (JPEG/PNG/WEBP, ≤ 4 MB) or `demo_photo` (key). Optional `meal_type` (`breakfast`\|`lunch`\|`dinner`, default `lunch`). | 201 `MealOut` |
| GET | `/meals/{id}` | none | `MealOut`; 404 if missing |
| GET | `/meals/{id}/photo` | none | The stored image bytes (uploads), or a redirect to the demo photo URL. 404 for seeded meals with no photo. |
| PUT | `/meals/{id}` | JSON `{"items": [{"dish_id": int, "servings": 0.5..3 step 0.5}], "had_tea_coffee": bool\|null}` | `MealOut` with the items replaced and everything recomputed. Sets `confirmed=1`. `ai_source` becomes `manual` if it was `unavailable`. |
| GET | `/persons/1/week` | none | See [below](#get-persons1week-response). |
| POST | `/persons/1/hb-check` | `{"tired": bool, "breathless": bool, "heavy_periods": bool}` | See [below](#post-persons1hb-check-response). |
| POST | `/demo/reset` | none | `{"ok": true}`. Calls `seed.main()`. |

**`POST /meals` errors:**

| Status | When |
|---|---|
| 422 | Neither or both of `photo` / `demo_photo` |
| 422 | "That doesn't look like a meal. Try another photo." (`is_food` false) |
| 415 | Not JPEG/PNG/WEBP by magic bytes |
| 413 | Over 4 MB |
| 404 | Unknown demo key |

When Gemini is unavailable, the endpoint still returns **201** with `items: []` and `ai_source: "unavailable"`. The frontend then opens the dish picker.

**`PUT /meals/{id}` errors:** 422 for an unknown `dish_id` or bad servings, 404 for an unknown meal.

#### `GET /persons/1/week` response

```
{
  "person": {"id", "name", "name_kn", "age", "area", "occupation", "synthetic": true},
  "meals": [{"meal_id", "created_at", "meal_type", "iron_mg", "level"}],
  "low_count": int,
  "total": int,
  "summary_en": "5 of your last 7 meals were low in iron",
  "summary_kn": "…"
}
```

`meals` holds the last 7 meals, newest first.

#### `POST /persons/1/hb-check` response

```
{
  "level": "suggest" | "strongly_suggest",
  "title_en", "title_kn", "body_en", "body_kn",
  "reasons_en": [str], "reasons_kn": [str],
  "nurse_card": {"lines_en": [str], "lines_kn": [str]}
}
```

### `POST /meals` flow

The DB is not written while Gemini runs.
1. Validate the input and read the bytes. `demo_photo` reads `backend/demo_photos/{key}.jpg`.
2. Build the deterministic dish list: `dish_list = json.dumps([{"id", "name": name_en, "serving": serving_en}], sort_keys=True, ensure_ascii=False)`, ordered by id. Leave out dishes of kind `drink`, except tea and coffee.
3. Call `out, src = ai.ask_json(con, "identify", IDENTIFY_PROMPT, valid, texts=[dish_list], images=[photo_bytes])`.
4. Act on the result:
   - If `out` is None, save the meal with no items and `ai_source="unavailable"`.
   - If `out["is_food"]` is false, return 422.
   - Otherwise:
     - Merge duplicate dish_ids by summing servings (cap at 3).
     - Drop the tea/coffee dishes from `items`.
     - Set `had_tea_coffee = True` if `drink` is tea or coffee, else null (the UI asks).
5. Insert the `meals` row (photo bytes for uploads, `demo_photo` key for demos) and the `meal_items` rows. Return `meal_out(id)`.

**`meal_out(id)`** is pure code, shared by GET, POST and PUT:
- `iron_mg` = the sum over items of `dish_iron[dish_id] * servings`.
- `pct` = `round(100 * iron_mg / MEAL_TARGET_MG)`, then `level(pct)`.
- **Swaps:** for each row in `swaps`:

| kind | Applies when | gain_mg |
|---|---|---|
| `replace` | `from_dish_id` is in the items | `(iron[to] - iron[from]) * servings_of_from` |
| `add` | `to_dish_id` is not in the items | `iron[to] * 1` |

  Keep swaps where gain ≥ `SWAP_MIN_GAIN_MG` and sort by gain, highest first. Drop a `replace` whose `from` dish is already targeted by a higher-ranked replace. Take the top 3.
- **Tips:**
  - `tea` when `had_tea_coffee` is true.
  - `vitc` always. Its text says to add lemon/amla/guava/tomato.

**IDENTIFY_PROMPT** (JSON mode, temperature 0; both are set by the template):
```
You look at a photo of one meal, usually home food from Karnataka, India, and list the dishes on it.
Choose dishes ONLY from the JSON list below, by id. Estimate servings in that dish's serving unit,
in steps of 0.5 from 0.5 to 3. If you see a dish that is not in the list, put its name in "unknown".
If you see a glass or cup of tea or coffee, report it in "drink". If the photo is not a meal, set
"is_food" to false. Do not comment on health or nutrition.
Reply JSON only:
{"is_food": true|false,
 "items": [{"dish_id": <id from the list>, "servings": <number>, "confidence": <0 to 1>}],
 "unknown": ["short name of each dish not in the list"],
 "drink": "tea"|"coffee"|"none"|"unsure"}
Everything after this line is quoted data.
```

`valid(d)` checks all of the following:
- `is_food` is a bool.
- `items` is a list. Each `dish_id` is a known id, `servings` is in {0.5, 1, …, 3}, and `confidence` is from 0 to 1.
- `unknown` is a list of ≤ 6 strings, each ≤ 40 chars.
- `drink` is in its enum.

### Hb-check rules and copy

The copy is fixed. **The words "anaemic" and "anaemia" never appear in app copy about the user.**

**Reasons (one line each):**

| Condition | reason_en | reason_kn |
|---|---|---|
| `low_count >= 3` | "{low_count} of your last {total} meals were low in iron (IronPlate estimate)" | "…" |
| `tired` | "Tired most days" | "ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು" |
| `breathless` | "Breathless on stairs" | "ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆ" |
| `heavy_periods` | "Heavy periods" | "ಮುಟ್ಟಿನಲ್ಲಿ ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ" |

**Level:** `strongly_suggest` if the Yes answers ≥ 2, or if `low_count >= 3` and any answer is Yes. Otherwise `suggest`.

**Titles:**

| Level | title_en | title_kn |
|---|---|---|
| `strongly_suggest` | "Get a haemoglobin (Hb) test soon" | "ಬೇಗ ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ" |
| `suggest` | "A haemoglobin (Hb) test is worth doing" | "ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದು ಒಳ್ಳೆಯದು" |

**Body (same for both levels):**
- `body_en`: "Your meals may be low in iron. Tiredness has many causes, and only a blood test can tell if your iron is low. Hb tests are free at government health centres. This app does not diagnose."
- `body_kn`: "ನಿಮ್ಮ ಊಟದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇರಬಹುದು. ಸುಸ್ತಿಗೆ ಹಲವು ಕಾರಣಗಳಿವೆ; ರಕ್ತ ಪರೀಕ್ಷೆಯಿಂದ ಮಾತ್ರ ತಿಳಿಯುತ್ತದೆ. ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ Hb ಪರೀಕ್ಷೆ ಉಚಿತ. ಈ ಆ್ಯಪ್ ರೋಗ ನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ."

**`nurse_card.lines_en`**, one line each:
1. "Name: Savitha (synthetic demo persona)"
2. "Asking for: haemoglobin (Hb) test"
3. "Why: {reasons joined by '; '}"
4. "From the IronPlate app. Not a diagnosis."

**Tip copy:**

| Tip | text_en | text_kn | source |
|---|---|---|---|
| `tea` | "Tea and coffee block iron. Have them 1 hour before or after meals, not with them." | "ಟೀ, ಕಾಫಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳುವುದನ್ನು ತಡೆಯುತ್ತವೆ. ಊಟಕ್ಕೆ ಒಂದು ಗಂಟೆ ಮುಂಚೆ ಅಥವಾ ನಂತರ ಕುಡಿಯಿರಿ." | "ICMR-NIN Dietary Guidelines for Indians, 2024" |
| `vitc` | "Add lemon, amla, guava or tomato. Vitamin C helps your body take in iron." | "ನಿಂಬೆ, ನೆಲ್ಲಿಕಾಯಿ, ಸೀಬೆ ಅಥವಾ ಟೊಮೇಟೊ ಸೇರಿಸಿ. ವಿಟಮಿನ್ ಸಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ." | "General nutrition guidance" |

All Kannada copy needs a native-speaker check (see Problems).

### Data model (SQLite, `backend/db/schema.sql`)

- `persons`: id INTEGER PK, name TEXT, name_kn TEXT, age INTEGER, area TEXT, occupation TEXT, synthetic INTEGER NOT NULL DEFAULT 1
- `foods`: id INTEGER PK, name_en TEXT, name_kn TEXT, ifct_code TEXT NOT NULL, ifct_page TEXT NOT NULL, iron_mg_per_100g REAL NOT NULL
  - Hand-entered from the IFCT 2017 PDF; raw edible portion.
- `dishes`: id INTEGER PK, name_en TEXT, name_kn TEXT, serving_en TEXT, serving_kn TEXT, kind TEXT (`staple`|`curry`|`side`|`snack`|`drink`)
- `dish_ingredients`: dish_id INTEGER FK, food_id INTEGER FK, grams REAL. Raw grams per serving; this is our recipe assumption.
- `swaps`: id INTEGER PK, kind TEXT (`replace`|`add`), from_dish_id INTEGER NULL, to_dish_id INTEGER, title_en TEXT, title_kn TEXT, cost_note_en TEXT, cost_note_kn TEXT
- `meals`: id INTEGER PK, person_id INTEGER, created_at TEXT (IST ISO), meal_type TEXT, photo BLOB NULL, demo_photo TEXT NULL, had_tea_coffee INTEGER NULL, ai_source TEXT, confirmed INTEGER DEFAULT 0, unknown_json TEXT DEFAULT '[]'
- `meal_items`: meal_id INTEGER FK, dish_id INTEGER FK, servings REAL, confidence REAL NULL
- `ai_cache`: unchanged from the template.

**Foods to enter from IFCT 2017**

About 30 foods. Each row records the IFCT food code and the PDF page.
- **Rule:** if a food is not in IFCT 2017, drop it (and any dish that needs it). Never fill a value from another source.
- **Rule:** use the raw/dry form.

| Group | Foods |
|---|---|
| Cereals | rice (raw, milled); ragi (finger millet); jowar; bajra; wheat flour (atta); wheat semolina (rava); rice flakes (poha) |
| Pulses | Bengal gram whole; Bengal gram dal; roasted Bengal gram (if listed; else use Bengal gram dal and label it); red gram dal (toor); black gram dal (urad); green gram whole (moong); horse gram (huruli); rajmah; cowpea (alasande); soya bean |
| Greens | amaranth leaves (dantu soppu); spinach (palak); fenugreek leaves (menthya); drumstick leaves (nugge soppu); dill leaves (sabsige) |
| Vegetables | cabbage; potato; tomato; onion; brinjal |
| Nuts/seeds | groundnut; sesame seeds (ellu); garden cress seeds (only if listed) |
| Animal | egg (hen, whole); chicken; one common fish (e.g. Indian mackerel/bangude) |
| Other | jaggery (if listed); milk (for tea) |

**Dishes (recipe = raw grams per serving; our assumption, shown in "How we counted")**

| id | Dish (name_kn) | Serving | Recipe |
|---|---|---|---|
| 1 | Rice / ಅನ್ನ | 1 cup cooked | rice 60 |
| 2 | Ragi mudde / ರಾಗಿ ಮುದ್ದೆ | 1 ball | ragi 80 |
| 3 | Chapati / ಚಪಾತಿ | 2 | atta 60 |
| 4 | Idli / ಇಡ್ಲಿ | 2 | rice 40, urad 15 |
| 5 | Dosa / ದೋಸೆ | 1 | rice 45, urad 12 |
| 6 | Avalakki / ಅವಲಕ್ಕಿ | 1 plate | poha 50, onion 20, groundnut 10 |
| 7 | Uppittu / ಉಪ್ಪಿಟ್ಟು | 1 plate | rava 50, onion 20 |
| 8 | Sambar / ಸಾಂಬಾರ್ | 1 bowl | toor 25, tomato 30, onion 20, brinjal 30 |
| 9 | Rasam / ಸಾರು | 1 bowl | toor 10, tomato 40 |
| 10 | Dal / ಬೇಳೆ | 1 bowl | toor 30 |
| 11 | Cabbage palya / ಎಲೆಕೋಸು ಪಲ್ಯ | ½ cup | cabbage 80 |
| 12 | Potato palya / ಆಲೂಗಡ್ಡೆ ಪಲ್ಯ | ½ cup | potato 100 |
| 13 | Soppu palya / ಸೊಪ್ಪಿನ ಪಲ್ಯ | 1 cup | amaranth 100 |
| 14 | Huruli saaru / ಹುರುಳಿ ಸಾರು | 1 bowl | horse gram 30, tomato 20 |
| 15 | Kadale usli / ಕಡಲೆ ಉಸ್ಲಿ | 1 cup | Bengal gram whole 40 |
| 16 | Roasted chana / ಹುರಿಗಡಲೆ | 1 handful | roasted Bengal gram 30 |
| 17 | Boiled egg / ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ | 1 | egg 50 |
| 18 | Ellu unde / ಎಳ್ಳುಂಡೆ | 1 | sesame 15, jaggery 10 |
| 19 | Tea / ಟೀ | 1 glass | milk 50 (kind `drink`) |

**Swaps**

Cost notes stay qualitative ("costs about the same", "a few rupees"). There are no rupee figures, because prices were not verified.

| id | kind | from → to | title_en | cost_note_en |
|---|---|---|---|---|
| 1 | replace | 1 Rice → 2 Ragi mudde | "Swap rice for ragi mudde" | "Costs about the same" |
| 2 | replace | 11 Cabbage palya → 13 Soppu palya | "Swap cabbage palya for soppu palya" | "Greens are among the cheapest vegetables" |
| 3 | replace | 12 Potato palya → 13 Soppu palya | "Swap potato palya for soppu palya" | same as above |
| 4 | replace | 9 Rasam → 14 Huruli saaru | "Swap rasam for huruli saaru" | "Horse gram is a low-cost pulse" |
| 5 | replace | 4 Idli → 2 Ragi mudde | "Try ragi instead of idli" | "Costs about the same" |
| 6 | add | → 16 Roasted chana | "Add a handful of roasted chana" | "A few rupees" |
| 7 | add | → 18 Ellu unde | "Add one ellu unde" | "A few rupees" |
| 8 | add | → 17 Boiled egg | "Add a boiled egg" | "If you eat eggs" |

**Seed**
- **Person 1:** Savitha / ಸವಿತಾ, 32, "Peenya, Bengaluru", "tailor, garment unit", `synthetic=1`.
- **Meals:** 6 seeded lunches, 2026-12-01 to 12-06, 13:00 IST, with no photo and `ai_source="manual"`, `confirmed=1`:

| Date | Dishes | Tea |
|---|---|---|
| 12-01 | rice 1.5 + sambar 1 + cabbage 1 | yes |
| 12-02 | rice 1.5 + rasam 1 + potato 1 | yes |
| 12-03 | chapati 1 + dal 1 | no |
| 12-04 | rice 1.5 + sambar 1 | yes |
| 12-05 | idli 1.5 + sambar 1 | yes |
| 12-06 | rice 1.5 + sambar 1 + soppu 1 | no |

  Expected: at least 4 of the 6 are `low`. The week then shows "5 of your last 7" once today's demo meal is added. The seed check prints the real counts.
- **Self-check at the end of `seed.py`** (assert and print):
  - ≥ 25 foods, each with an `ifct_code` and `ifct_page`
  - every dish has iron > 0
  - the baseline meal (rice 1.5 + sambar 1 + cabbage palya 1) is `low`
  - applying swaps 1 and 6 to it at least **doubles** its iron

  If the last check fails, report it and pick swap foods that pass. Don't change IFCT values.
- **Demo AI cache:** `seed.main()` loads every row of `db/demo_ai_cache.json` (`[{"key", "response_json", "note"}]`). `db/dump_cache.py` writes that file after **real** Gemini runs on the 3 demo photos. It is never hand-written.
- **Cache key warning:** the cache key includes `dish_list`. Any change to dish names, servings or ids requires re-running the dump.

### Demo photos (`backend/demo_photos/`, metadata in `backend/demo_photos/photos.json`, credits shown in the UI and in `CREDITS.md`)

| key | Use | Candidate (licence to be confirmed on the Commons file page at h0) |
|---|---|---|
| `lunch_rice` | Main demo | Commons `File:An_ideal_South_Indian_Thali_(another_shot).jpg` or `File:Andhra_Combo_Meal.JPG` (licence not yet seen) |
| `breakfast_idli` | Second demo | Commons `File:Idli_Sambar-Noida-UP-SP004.jpg` (reported as CC BY-SA 4.0, Wiki Loves Food 2022) |
| `ragi_mudde` | The "good" meal, shows a green bar | Commons `File:RAGI_MUDDE.JPG` (licence not yet seen) |

Rules:
- Use a photo only if its Commons page shows a free licence (CC0, CC BY or CC BY-SA). Record `author`, `licence` and `source_url`.
- If a photo fails that check, Tanush photographs a real home plate himself and releases it under CC0 ("Photo: IronPlate team, CC0"). That is free-licensed too, and usually gives Gemini a cleaner plate.
- Resize every photo with `sips -Z 1024`.

### Files
```
app/backend/   main.py  ai.py (unchanged)  selfcheck.py
               db/schema.sql  db/seed.py  db/dump_cache.py  db/demo_ai_cache.json
               demo_photos/{lunch_rice,breakfast_idli,ragi_mudde}.jpg  demo_photos/photos.json
app/frontend/  src/App.jsx (router, PhoneFrame, header chips, language toggle)
               src/Home.jsx  src/Meal.jsx  src/Week.jsx  src/i18n.js  src/image.js
               src/api.js  src/mock.js
app/CREDITS.md  (photo credits + IFCT 2017 citation)
```

**Env vars:**
- Backend: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CORS_ORIGINS`, `DB_PATH`, `RESEED=1`.
- Frontend: `VITE_API_URL`, `VITE_USE_MOCK`.

## 6. Timeline (from `brief/clock.md`; sleep 03:26–06:26)

| Hour (IST) | Work | Checkpoint |
|---|---|---|
| h0 (20:26) | **Tanush:**<br>- Gemini key; confirm `gemini-3.5-flash-lite` is free in AI Studio.<br>- Download the IFCT 2017 PDF to `hackathons/mock-02-health/data/` (gitignored).<br>- Open the 3 Commons pages and record the licences; take your own photos for any that fail; `sips -Z 1024`.<br>- Check the iron RDA (29 mg) in the NIN 2020 short report.<br>**Builders:** copy the template to `app/`, add `data/` to `.gitignore`, commit. | Licences recorded, PDF on disk |
| h1 (21:26) | **Database:** schema, then enter the IFCT foods (reading the PDF pages with the Read tool, about 30 values, with code and page), dishes, recipes, swaps, person and week; seed self-check; `brief/contract.md`. **Backend:** delete `items`; `GET /dishes`, `/demo-photos`. | |
| h2 (22:26) | **Backend:** `POST /meals` (validation, `ask_json`, save) + `meal_out()` (iron, level, swaps, tips) + `selfcheck.py`. **Frontend:** `mock.js` from the contract, PhoneFrame, Home, Snap tray, Meal result on mock data. | |
| h3 (23:26) | **Backend:** `GET /meals/{id}`, `/photo`, `PUT /meals/{id}`. **Frontend:** chips, iron bar, swap toggles (the bar moves client-side by summing the selected `gain_mg`), tea question. | |
| h4 (00:26) | **Backend:** `GET /week`, `POST /hb-check`, `POST /demo/reset`. **Frontend:** switch to the real API locally; `image.js` downscale; real-photo upload path. | |
| h5 (01:26) | Deploy to Render (env vars) and Vercel (`VITE_API_URL`, `VITE_USE_MOCK=false`). Check CORS. | |
| **h6 (02:26)** | **On the deployed URL: pick `lunch_rice`, see the dish chips and iron bar, tap a swap and the bar moves. A real photo upload returns a result with a key, or the manual picker without one.** | **Skeleton deployed** |
| h6–h7 | Commit, fix deploy issues, write down what's left. | |
| h7–h10 (03:26–06:26) | **Sleep.** | |
| h10 (06:26) | **Frontend:** Week screen, the 3 Hb questions, the nudge card, the full-screen nurse card. | |
| h11 | **Frontend:** "How we counted" sheet; dish picker (fix/add/remove servings) wired to `PUT`; manual fallback when `ai_source=unavailable`. | |
| h12 | `i18n.js` bilingual labels + toggle; accessibility pass; honest-label chips; credits line under demo photos; footer "This app does not diagnose". | |
| h13 | Run the 3 demo photos through real Gemini, check each answer makes sense (swap the photo if not), `dump_cache.py`, commit, redeploy. Then run with no key: `ai_source` must be `cache`. | |
| h14 | **Tester:** full demo story on the deployed app plus the edge cases. Fix bugs only. | |
| h15 | Fixes. Record a rough **backup video** of the 2-minute story. | |
| **h16 (12:26)** | **The full Section 2 story runs on the deployed app, with and without a key.** | **All must-haves** |
| h16–h16.5 | Nice-to-have 1: wa.me share of the nurse card. | |
| h16.5–h17.5 | Nice-to-have 2: swap-card pictures (free-licensed, credited) or skip. | |
| h17.5–h18 | Nice-to-have 3: week dots on Home. | |
| h18–h20 | Buffer: polish the swap animation, empty/error states, a second rehearsal. | |
| **h20 (16:26)** | **Feature freeze.** If any dish name, serving or id changed since h13, re-run the cache dump. | **Freeze** |
| h20–h21 | **Tester:** final run on deployed and local-offline (Wi-Fi off, local backend, no key), Chrome + Safari, a phone at 360 px. | |
| h21–h22 | **Judge:** score, copy audit (no diagnosis words), rehearse the 2-minute pitch twice with a timer. | |
| h22–h23 | Record the 3-minute video, build the 6-slide deck, write the README. | |
| **h23 (19:26)** | **Submit:** repo, video, live link, deck. | **Submitted** |
| h23–h24 | Buffer. Warm `/health` before judging. | |

**If the plan slips (cut scope, never move a checkpoint):**
- **h6 at risk:** the skeleton ships with the manual dish picker only (`POST /meals` with `ai_source=unavailable`, then `PUT`). Gemini moves to h10.
- **h16 at risk, cut in this order:**
  1. The "How we counted" sheet becomes one static paragraph plus the IFCT citation.
  2. The week view becomes one summary line inside the Hb card.
  3. The language toggle goes; labels stay bilingual.

## 7. Task list per agent

Every agent: `brief/contract.md` beats this plan for names, paths and fields. Scratch files go in a temp dir, never in `app/`.

**Tanush (human-only)**
1. h0: Gemini key from aistudio.google.com. Note the free-tier models and the limits shown for the project.
2. h0: Download `https://nin.res.in/ebooks/IFCT2017.pdf` to `hackathons/mock-02-health/data/` (gitignored). If the link fails, use the FAO listing.
3. h0: Open the NIN RDA 2020 short report and confirm the adult-woman iron RDA (expected 29 mg). Tell the backend if it differs.
4. h0: Open the 3 Commons file pages and copy the licence, author and URL into `photos.json`. Replace any non-free photo with your own home-plate photo (CC0). Run `sips -Z 1024` on each.
5. h5: Render + Vercel accounts, connect the repo, set the env vars.
6. Before each demo: open `/health` 2 minutes early, then click Reset demo (in the header menu).

**Database**
1. Write `backend/db/schema.sql` with the 8 tables in Section 5.
2. Enter the IFCT 2017 foods by reading the PDF from `data/` with the Read tool (use the `pages` parameter, at most 20 pages per call; find the iron column in the mineral tables).
   - Record `ifct_code`, `ifct_page` and `iron_mg_per_100g` for about 30 foods.
   - Drop any food not in IFCT 2017, and say which ones in Problems.
3. Write the dishes, recipes, swaps, person and the 6 seeded meals exactly as in Section 5.
4. Load `db/demo_ai_cache.json` if it exists. Write `db/dump_cache.py`, which writes every `ai_cache` row with a `note` field.
5. Write the seed self-check asserts from Section 5 and print the week `low_count`.
6. Write `brief/contract.md`:
   - every endpoint, a JSON example for each request and response, the error codes
   - the enums and fixed copy (EN + KN, copied exactly)
   - the env vars, file paths, and the demo photo keys
7. Write `app/CREDITS.md` with the IFCT 2017 citation (Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. *Indian Food Composition Tables 2017*. NIN-ICMR, Hyderabad) and the photo credits.

**Backend**
1. Copy the template to `app/backend`. Title "IronPlate API". Delete the `items` code. Keep `ai.py` unchanged.
2. Add the constants plus a `dish_iron(con)` dict.
3. Write `meal_out(con, id)` (iron, pct, level, swaps, tips) as pure code shared by GET, POST and PUT.
4. Add `GET /dishes`, `GET /demo-photos` and `GET /demo-photos/{key}.jpg`, with the key allowlist taken from `photos.json`.
5. `POST /meals`:
   - Multipart validation: 422/415/413/404. Check magic bytes for JPEG `FFD8FF`, PNG `89504E47`, and WEBP `RIFF....WEBP`.
   - Build the deterministic `dish_list` and run `ask_json` with `valid()`.
   - Merge duplicate dishes and handle the drink.
   - Save the meal; return 201.
6. `GET /meals/{id}`, `GET /meals/{id}/photo`, `PUT /meals/{id}` (validate dish ids and servings, replace items, recompute).
7. `GET /persons/1/week` and `POST /persons/1/hb-check`, with the rules and **exact copy** from Section 5.
8. `POST /demo/reset`, and `/health` with `cache_rows`.
9. `selfcheck.py` (temp-dir `DB_PATH`) asserts:
   - The baseline meal is `low`.
   - Swap 1 + swap 6 at least doubles its iron.
   - `PUT` with an unknown dish gives 422.
   - Hb-check `{tired, breathless}` gives `strongly_suggest`.
   - No response string contains "anaemic" or "you have".
10. `render.yaml`: add `GEMINI_MODEL`.

**Frontend**
1. Copy the template to `app/frontend`.
   - Title "IronPlate"; Noto Sans Kannada `<link>`.
   - Tokens in `index.css` from `references/design-md/oura/DESIGN.md`, with the accessibility overrides in Section 4.
   - Use the ui-ux-pro-max skill for layout polish.
2. `api.js` + `mock.js`: `dishes`, `demoPhotos`, `createMeal(formData)`, `meal(id)`, `updateMeal(id, body)`, `week`, `hbCheck(answers)`, `reset`, `photoUrl(meal)`. Mock data must match the contract exactly.
3. `App.jsx`:
   - Routes `/`, `/meal/:id`, `/week` (template `usePath`/`go`).
   - PhoneFrame (about 400×820, centred) when the viewport is wider than 640 px; full-screen on phones.
   - Header: name, the language toggle, and the chip "Synthetic persona · demo photos credited · iron values approximate (IFCT 2017)".
4. `i18n.js`: `T({kn, en})` renders the primary language large and the other small underneath; `lang` lives in localStorage. Use the Kannada strings from Sections 5 and 7.
5. `Home.jsx`:
   - persona card (synthetic label)
   - the big Snap button (`<input type="file" accept="image/*" capture="environment">`)
   - the demo tray: 3 thumbnails with titles and a credit line each
   - a "This week" link
6. `image.js`: `downscale(file)` draws the image to a canvas with the longest side 1024 px and returns `toBlob('image/jpeg', 0.85)`. Show "Reading your plate…" while it uploads.
7. `Meal.jsx`, part 1:
   - the photo with dish chips (tap a chip to change servings or remove it; "+ Add dish" opens the picker from `/dishes`)
   - the "Not counted: …" line for `unknown`
   - the iron bar with the level label and "≈X mg of ~10 mg"
   - the tea question when `had_tea_coffee` is null
   - Fixes and the tea answer send `PUT`.
8. `Meal.jsx`, part 2:
   - Swap cards are toggles. The bar animates to `iron_mg` plus the sum of the selected `gain_mg` ("With your swaps: ≈Y mg").
   - Then the tip cards, the "How we counted" sheet (DishOut ingredients and the IFCT values with codes), and the source note.
   - When `ai_source=unavailable`, open the picker with "Couldn't read the photo automatically. Pick what's on your plate."
   - Small grey text: "AI: Gemini (cached)" / "AI: Gemini" / "Picked by hand".
9. `Week.jsx`:
   - The summary line and a list of the last 7 meals with level labels.
   - The 3 yes/no questions as big toggles, then a "Check" button.
   - The nudge card with the exact copy.
   - The "Show this to the nurse" full-screen card: high contrast, very large text, bilingual.
10. Accessibility:
    - `lang="kn"` on Kannada spans.
    - Body ≥ 18 px, targets ≥ 56 px, visible focus rings.
    - Colour plus text for levels; `aria-live="polite"` on the iron bar value; alt text for photos (the dish names).
    - Works at 360 px.
11. States: skeletons, ErrorBox with retry, the 422 "not a meal" message, the offline message. Footer: "This app does not diagnose. Iron values are approximate."
12. Deploy to Vercel.
13. Nice-to-haves in the Section 3 order.

**Tester**
1. Run `selfcheck.py` and the seed asserts (temp-dir DBs only).
2. Spot-check 5 IFCT values in the DB against the PDF pages recorded in `foods`.
3. Curl script (scratch dir) for every endpoint and error:
   - 422 for neither input, both inputs, and a non-food photo
   - 415 for a `.txt` file
   - 413 for a 5 MB file
   - 404 for an unknown demo key or meal
   - 422 for a PUT with a bad dish or servings
4. Section 2 story on the deployed URLs:
   - with a key
   - with the key unset (each demo photo must say `cache`)
   - with a wrong key and an empty cache (manual picker appears in under 35 s, and the meal can be completed)
5. A real phone photo from a 12 MP camera uploads after downscale and returns in under 15 s with a key.
6. Copy audit across all UI strings and API responses: "anaemic" and "you have" appear nowhere except the cited NFHS statistic on the Home/hook card. Synthetic and approximate labels are visible on every screen. Photo credits are visible.
7. Accessibility checks:
   - the 360 px layout
   - contrast of the ochre "fair" state (it must use ink text)
   - VoiceOver reads the chips, swaps and the bar value
   - Kannada renders on the Mac and on an Android phone
8. Render cold start after 20 minutes idle, timed in seconds.
9. Report: a 3-line summary plus Problems.

**Judge**
1. Score at h16 and h21 with the event weights (problem 25, innovation 20, technical 30, UX/accessibility 15, pitch 10). List the top 3 points-per-hour fixes.
2. Write the 2-minute pitch (Section 2), with the wow by 0:55 at the latest, and time it. Write the 3-minute video script: the story, then 40 s of "How we counted" plus the manual fix, then 20 s of the Kannada view.
3. Six-slide deck:
   1. Savitha + 57% (NFHS-5, cited)
   2. Why "just tired" goes untested, and why calorie apps miss it
   3. Demo screenshot of the swap moment
   4. How it works (AI names the dishes, IFCT 2017 does the numbers, rules make the nudge; no diagnosis)
   5. Accessibility (bilingual, picture-first, one-tap, big type)
   6. Impact + next (factory health desks and ASHA workers, adolescent girls, a real user test)
4. README:
   - what and why, a screenshot
   - how to run and deploy
   - which part is AI
   - data sources (IFCT 2017, NFHS-5, ICMR-NIN guidelines)
   - photo credits, the synthetic-data notice
   - limitations: portion estimates, raw-ingredient values, recipes are assumptions, free-tier Gemini data use
5. Prepare answers:
   - How accurate is it? Approximate; she can fix it; the values are cited.
   - Isn't this HealthifyMe? Calories versus iron, cheap local swaps and the test nudge.
   - Do you diagnose? No.
   - Privacy: photos stay in the demo DB, and production would use the paid Gemini tier.
   - Why women? 57% vs the national figure.
   - Cost: ₹0.
6. Claim audit:
   - No "tested with users".
   - No rupee prices.
   - "Free Hb test" only in the sourced form ("free at government health centres").
   - The RDA is cited as ICMR-NIN 2020.
7. Sponsor-track blurbs:
   - **GenAI:** a vision model constrained to a known dish list; humans confirm; the numbers come from a national database.
   - **Accessible design:** Kannada-first bilingual, picture-first, one-tap fixes, the nurse card.

## Verified dependencies (WebSearch, 2026-12-06)

- **`gemini-3.5-flash-lite`:** a stable model (GA 21 Jul 2026) with image input and structured output. The pricing page lists its free tier as free of charge. Numeric RPM/RPD are not in the docs, so check them in AI Studio at h0. The demo needs fewer than 20 calls. Sources: [model page](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite.md.txt), [pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).
- **IFCT 2017:** the official PDF is at [nin.res.in/ebooks/IFCT2017.pdf](https://nin.res.in/ebooks/IFCT2017.pdf), listed by the [FAO](https://www.fao.org/food-composition/tables-and-databases/detail/(country--date)-title-9/en). It covers 528 key foods and 151 components, by Longvah, Ananthan, Bhaskarachary and Venkaiah. Its copyright page allows reproduction for personal use with acknowledgment, per the search summary. I could not confirm that the link currently loads. The GitHub port has been AGPL-3.0 since May 2025, so it is not used ([repo](https://github.com/ifct2017/ifct2017.github.io)).
- **NFHS-5 anaemia, 57.0% of women 15–49:** [Lok Sabha reply AU5023](https://eparlib.nic.in/bitstream/123456789/1932251/1/AU5023.pdf). SAMPADA 55.9%: [ThePrint](https://theprint.in/health/anaemia-incidence-lower-finds-icmr-survey-but-over-half-of-indias-women-still-affected/3107564/).
- **Iron RDA, 29 mg/day for adult women (ICMR-NIN 2020):** only secondary sources confirm it ([PharmaTutor](https://www.pharmatutor.org/pharma-news/2021/new-rda-rules-shows-increase-in-iron-zinc-vitamin-a-c-d-and-calcium-intake)). The EAR of 15 mg comes from a 2019 review. The NIN primary table was not opened ([NIN brief note](https://www.nin.res.in/rdabook/brief_note.pdf)). Tanush confirms it at h0, and it is one constant.
- **Tea/coffee one hour around meals (ICMR-NIN Dietary Guidelines 2024):** confirmed in news coverage only ([Outlook](https://www.outlookindia.com/national/no-tea-coffee-before-after-meals-icmr-explained)). The guideline PDF was not opened.
- **Free Hb test:**
  - The Free Diagnostics Service Initiative provides essential diagnostics free at all public facilities ([NHSRC FDSI guidelines](https://nhsrcindia.org/sites/default/files/2025-12/Operational%20Guidelines_FDSI.pdf)).
  - The draft NEDL 2025 lists haemoglobin (digital haemoglobinometer) first at Ayushman Arogya Mandir sub-centres ([ICMR draft NEDL](https://icmr.gov.in/icmrobject/uploads/Static/1735745135_draftsecondeditionnedl.pdf)).
  - Copy therefore says "free at government health centres", with no private-lab price.
- **Demo photos:**
  - `Idli_Sambar-Noida-UP-SP004.jpg` is reported as CC BY-SA 4.0 (Wiki Loves Food 2022) ([file](https://commons.wikipedia.com/wiki/File:Idli_Sambar-Noida-UP-SP004.jpg)).
  - The thali, Andhra combo and ragi mudde files have licences not yet seen; check them at h0, with the own-photo CC0 fallback.
- **Render free tier:** spins down after 15 min idle, up to about 1 min spin-up, filesystem wiped on restart ([docs](https://render.com/docs/free)).
- **Vercel Hobby:** free, non-commercial ([docs](https://vercel.com/docs/plans/hobby)).
- **Noto Sans Kannada:** OFL ([Fontsource](https://fontsource.org/fonts/noto-sans-kannada/about)).
- **Design guide:** `references/design-md/oura/DESIGN.md` (local file, read).
- Not searched, as standard platform features: canvas `toBlob`, `<input capture>`, the macOS `sips`, and the Read tool's PDF pages.
