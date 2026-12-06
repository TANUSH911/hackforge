# Contract: IronPlate API (single source of truth)

The backend implements this and the frontend calls it. It beats `brief/plan.md` for names, paths, fields, env vars and data files. All numbers in the examples are real outputs of the seeded data.

## Changes from plan

1. **Demo files location.** Photos, `photos.json` and `CREDITS.md` live in `app/backend/db/demo/`, not `backend/demo_photos/` or `app/CREDITS.md`. The URL is still `/api/demo-photos/{key}.jpg`.
2. **Demo photos.** No free photo shows rice + sambar + cabbage palya with a low-iron plate, so:
   - `lunch_rice` is ManasaRao's home meal: rice, sambar, rasam, a little dal, plus 5 dishes we don't list.
   - `breakfast_idli` is an idli-sambar and coffee at a Bengaluru darshini (Udupi Upahar, Wilson Garden), not the Noida photo. The coffee triggers the tea tip on its own.
   - `ragi_mudde` is `RAGI_MUDDE.JPG` as planned.
   - All three are CC BY-SA 4.0, confirmed through the Commons API.
3. **Demo numbers changed** (real values, not the plan's guesses):
   - Lunch is ≈2.9 mg (30%, Low).
   - The swap cards are: ragi mudde **+5.0**, rasam → huruli saaru **+2.2**, roasted chana **+1.8**.
   - Ragi plus chana gives ≈9.7 mg (100%, Good).
   - The cabbage → soppu card does not appear for this photo.
4. **Swap 7 changed** from "Add one ellu unde" to "Swap plain dal for huruli saaru" (replace dish 10 → 14). Ellu unde adds a fixed +2.7 mg, so it would always outrank roasted chana (+1.8) and push chana out of the top 3. The scripted chana swap would then never show. Ellu unde is still a dish in the picker.
5. **IFCT gaps.**
   - IFCT 2017 has no roasted Bengal gram, so hurigadale uses the raw Bengal gram dal value (B001), with a `note` that the UI shows.
   - Dill leaves are not in IFCT 2017 and were dropped. No dish used them.
6. **Added fields.**
   - `foods.ifct_name` (the exact IFCT label) and `dish_ingredients.note`.
   - `persons.area_kn`, `persons.occupation_kn` and `persons.created_at`.
   - `licence_url`, `credit` and `meal_type` in `photos.json`.
7. **Week line.** With the plan's 6 seeded lunches, 5 of 6 are low, so the demo shows **"6 of your last 7"** (not "5 of 7") once today's lunch is added.
8. **AI cache format.**
   - `db/demo_ai_cache.json` rows are `{"photo", "placeholder", "note", "response"}`.
   - `seed.py` computes each cache key from the photo bytes and the current dish list, so a dish rename can't silently break the cache.
   - **The three answers are hand-written placeholders** (there was no Gemini key at build time). See [AI cache](#ai-cache-and-the-honest-label).
9. **Shared helpers in `seed.py`** that the backend must use: `dish_list_json(con)`, `dish_iron(con)`, `DEMO` and `main()`.
10. **Small API additions** (all small):
    - `PUT /meals/{id}`: `items` is optional.
    - `PUT` rejects drink dishes.
    - A meal with no items gets `swaps: []` and `tips: []`.
    - The week skips meals with no items.
    - Copy added for an empty week and for an Hb check with no reasons.
11. **RDA confirmed.** 29 mg/day for adult women is in ICMR-NIN *Nutrient Requirements for Indians 2020, brief note*, Table 4, p. 6 (https://www.nin.res.in/rdabook/brief_note.pdf). So `RDA_IRON_MG = 29` stands.
12. **Honest AI label (backend, after the database step).** A cached answer is labelled "Saved demo answer", and only a live call says "AI: Gemini". The plan's "AI: Gemini (cached)" is dropped. See [AI source labels](#enums-and-fixed-copy).
13. **500 errors are JSON (backend).** An unexpected server error returns `500 {"detail": "Something went wrong on the server. Try again."}`, never a stack trace.

## Files and shared code

| Path (under `app/backend/`) | What |
|---|---|
| `db/schema.sql` | 8 tables: `persons`, `foods`, `dishes`, `dish_ingredients`, `swaps`, `meals`, `meal_items`, `ai_cache` |
| `db/seed.py` | `main()` drops and rebuilds the DB, then runs a self-check. Run it with `python3 db/seed.py [path.db]`. |
| `db/demo_ai_cache.json` | The AI answers for the 3 demo photos, loaded into `ai_cache` by `seed.main()` |
| `db/dump_cache.py` | `GEMINI_API_KEY=... .venv/bin/python db/dump_cache.py` replaces the placeholders with real Gemini answers |
| `db/demo/{lunch_rice,breakfast_idli,ragi_mudde}.jpg` | Demo photos, 1024 px, CC BY-SA 4.0 |
| `db/demo/photos.json` | Demo photo metadata. It is also the key allowlist. |
| `db/demo/CREDITS.md` | IFCT 2017 citation, RDA source, photo credits, synthetic-data notice |

**The backend must use these from `seed.py`, not its own copies:**
- **`seed.dish_list_json(con)`:** the exact `texts=[...]` string for `ai.ask_json(con, "identify", IDENTIFY_PROMPT, valid_identify, texts=[seed.dish_list_json(con)], images=[photo_bytes])`. Its bytes are part of the cache key.
- **`seed.dish_iron(con)`:** `{dish_id: mg per serving, unrounded}`.
- **`seed.DEMO`:** the folder of demo photos. For a demo key, read `seed.DEMO / f"{key}.jpg"` **byte for byte**: no re-encoding, because the bytes are in the cache key.
- **`seed.main()`:** used for `RESEED=1` and `POST /demo/reset`.

**`main.py` must define** `IDENTIFY_PROMPT` (str) and `valid_identify(d) -> bool` at module level. `db/dump_cache.py` imports them.

## Constants (`main.py`)

| Name | Value |
|---|---|
| `PERSON_ID` | `1` |
| `RDA_IRON_MG` | `29` (ICMR-NIN 2020, adult women) |
| `MEAL_TARGET_MG` | `round(RDA_IRON_MG / 3, 1)` = **9.7** |
| `SWAP_MIN_GAIN_MG` | `1.0` |
| max swaps shown | 3 |
| `SOURCE_NOTE_EN` | `Iron values are approximate, from IFCT 2017 (NIN-ICMR) and standard home recipes.` |
| `SOURCE_NOTE_KN` | `ಅಂದಾಜು ಮೌಲ್ಯಗಳು, IFCT 2017 (NIN-ICMR) ಮತ್ತು ಸಾಮಾನ್ಯ ಮನೆ ಅಡುಗೆ ಆಧಾರಿತ.` |

## Maths and rounding (backend and frontend)

- All maths uses unrounded values. Round only on output, with Python `round(x, 1)` for mg and `round(x)` for pct.
- `dish_iron = seed.dish_iron(con)`, which is mg per serving.
- `items[].iron_mg = round(dish_iron[d] * servings, 1)`.
- `iron_mg = round(Σ dish_iron[d] * servings, 1)`. `pct = round(100 * Σ / MEAL_TARGET_MG)`.
- `level`: `low` if pct < 50, `fair` if pct < 90, else `good`.
- **Swaps:**
  - For each row in `swaps` (by id):
    - `replace` applies if `from_dish_id` is in the items: `gain = (dish_iron[to] - dish_iron[from]) * servings_of_from`.
    - `add` applies if `to_dish_id` is **not** in the items: `gain = dish_iron[to]`.
  - Keep `gain >= 1.0`, sort by gain descending (ties by swap id), skip a `replace` whose `from_dish_id` was already used by a higher one, and take the top 3. `gain_mg = round(gain, 1)`.
  - If `items` is empty: `swaps = []`.
- **Tips:** `tea` first if `had_tea_coffee` is true, then `vitc` always. If `items` is empty: `tips = []`.
- **Frontend swap preview:** the bar shows `iron_mg + Σ selected gain_mg`, with `pct = round(100 * that / target_mg)` and the same level thresholds. Swaps are toggles in the UI only. They are never saved.

## Enums and fixed copy

| Enum | Values |
|---|---|
| `dishes.kind` | `staple`, `curry`, `side`, `snack`, `drink` (order for lists: staple, curry, side, snack, drink) |
| `meal_type` | `breakfast`, `lunch`, `dinner` (default `lunch`) |
| `level` | `low`, `fair`, `good` |
| `ai_source` | `cache` (seeded or earlier answer), `gemini` (live call), `unavailable` (no AI answer; the user must pick), `manual` (was `unavailable`, then fixed by hand; also the seeded week). UI labels are in the table below. |
| `swaps.kind` | `replace`, `add` |
| `tips[].key` | `tea`, `vitc` |
| hb `level` | `suggest`, `strongly_suggest` |

**AI source labels (UI).** These are the only labels allowed. Only a live call may say "Gemini". `cache` never does: the 3 demo answers are hand-written placeholders (see [AI cache](#ai-cache-and-the-honest-label)), and "Saved demo answer" stays true even after a real dump.

| `ai_source` | English | Kannada |
|---|---|---|
| `cache` | Saved demo answer | ಉಳಿಸಿದ ಡೆಮೊ ಉತ್ತರ |
| `gemini` | AI: Gemini | AI: Gemini |
| `unavailable` | Couldn't read the photo automatically. Pick what's on your plate. | (frontend i18n) |
| `manual` | Picked by hand | ಕೈಯಿಂದ ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ |

**Level labels (UI):**

| Level | Colour | English | Kannada |
|---|---|---|---|
| `low` | red `#B3261E` | Low | ಕಡಿಮೆ |
| `fair` | ochre `#bc924c`, ink text | Fair | ಪರವಾಗಿಲ್ಲ |
| `good` | forest `#224228` | Good | ಒಳ್ಳೆಯದು |

**Tips:**

| key | text_en | text_kn | source |
|---|---|---|---|
| `tea` | Tea and coffee block iron. Have them 1 hour before or after meals, not with them. | ಟೀ, ಕಾಫಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳುವುದನ್ನು ತಡೆಯುತ್ತವೆ. ಊಟಕ್ಕೆ ಒಂದು ಗಂಟೆ ಮುಂಚೆ ಅಥವಾ ನಂತರ ಕುಡಿಯಿರಿ. | ICMR-NIN Dietary Guidelines for Indians, 2024 |
| `vitc` | Add lemon, amla, guava or tomato. Vitamin C helps your body take in iron. | ನಿಂಬೆ, ನೆಲ್ಲಿಕಾಯಿ, ಸೀಬೆ ಅಥವಾ ಟೊಮೇಟೊ ಸೇರಿಸಿ. ವಿಟಮಿನ್ ಸಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. | General nutrition guidance |

**Week summary**, where `{t}` is total and `{n}` is low_count:
- **en:** `{n} of your last {t} meals were low in iron`
- **kn:** `ನಿಮ್ಮ ಕೊನೆಯ {t} ಊಟಗಳ ಪೈಕಿ {n} ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇತ್ತು`
- **When `total` is 0:** en `No meals logged yet`, kn `ಇನ್ನೂ ಯಾವುದೇ ಊಟ ದಾಖಲಾಗಿಲ್ಲ`

**Hb check reasons**, in this order:

| Condition | reason_en | reason_kn |
|---|---|---|
| `low_count >= 3` | `{n} of your last {t} meals were low in iron (IronPlate estimate)` | `ಕೊನೆಯ {t} ಊಟಗಳ ಪೈಕಿ {n} ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ (IronPlate ಅಂದಾಜು)` |
| `tired` | `Tired most days` | `ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು` |
| `breathless` | `Breathless on stairs` | `ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆ` |
| `heavy_periods` | `Heavy periods` | `ಮುಟ್ಟಿನಲ್ಲಿ ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ` |

**Hb level:** `strongly_suggest` if the Yes answers ≥ 2, or if `low_count >= 3` and at least one answer is Yes. Otherwise `suggest`.

| Level | title_en | title_kn |
|---|---|---|
| `strongly_suggest` | Get a haemoglobin (Hb) test soon | ಬೇಗ ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ |
| `suggest` | A haemoglobin (Hb) test is worth doing | ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದು ಒಳ್ಳೆಯದು |

**Body text (both levels):**
- **body_en:** `Your meals may be low in iron. Tiredness has many causes, and only a blood test can tell if your iron is low. Hb tests are free at government health centres. This app does not diagnose.`
- **body_kn:** `ನಿಮ್ಮ ಊಟದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇರಬಹುದು. ಸುಸ್ತಿಗೆ ಹಲವು ಕಾರಣಗಳಿವೆ; ರಕ್ತ ಪರೀಕ್ಷೆಯಿಂದ ಮಾತ್ರ ತಿಳಿಯುತ್ತದೆ. ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ Hb ಪರೀಕ್ಷೆ ಉಚಿತ. ಈ ಆ್ಯಪ್ ರೋಗ ನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ.`

**Nurse card lines.** `{name}` and `{name_kn}` come from `persons`. If there are no reasons, use `Why: routine check` / `ಕಾರಣ: ಸಾಮಾನ್ಯ ತಪಾಸಣೆ`.

| # | lines_en | lines_kn |
|---|---|---|
| 1 | `Name: {name} (synthetic demo persona)` | `ಹೆಸರು: {name_kn} (ಕಾಲ್ಪನಿಕ ಡೆಮೊ ವ್ಯಕ್ತಿ)` |
| 2 | `Asking for: haemoglobin (Hb) test` | `ಬೇಕಾಗಿರುವುದು: ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ` |
| 3 | `Why: {reasons_en joined by "; "}` | `ಕಾರಣ: {reasons_kn joined by "; "}` |
| 4 | `From the IronPlate app. Not a diagnosis.` | `IronPlate ಆ್ಯಪ್ ಮೂಲಕ. ಇದು ರೋಗ ನಿರ್ಣಯವಲ್ಲ.` |

**Copy rule:** "anaemic", "anaemia" and "you have" never appear in API responses or UI copy about the user. The only exception is the cited NFHS-5 statistic on the hook card.

## Endpoints

- **Base path:** everything is under `/api`. `GET /health` is also at the root.
- **Errors:** errors are `{"detail": "<message>"}` with the exact messages below. FastAPI's own 422 for malformed JSON has a list `detail`. That is fine: `api.js` falls back to "Request failed (422)". Any unexpected server error is `500 {"detail": "Something went wrong on the server. Try again."}`.
- **Paths:** `photo_url` and demo `url` are paths on the API host. The frontend prefixes them with `VITE_API_URL`.
- **Timestamps:** IST ISO 8601 with offset, to the second: `datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat(timespec="seconds")` → `2026-12-07T11:02:15+05:30`.
- **IDs:** after a reset, the first meal you create is id **7**. Meals 1–6 are the seeded week.

### GET /health
**200:**
```json
{"ok": true, "ai": "demo-cache only", "cache_rows": 3}
```
- `ai` is `"on"` when `GEMINI_API_KEY` is set.
- `cache_rows` is `SELECT COUNT(*) FROM ai_cache`.

### GET /api/dishes
**200:** all 19 dishes (`DishOut`), ordered by kind (staple, curry, side, snack, drink), then `name_en`.
- `ingredients` are ordered by grams descending, then `food_id`.
- `iron_mg = round(dish_iron, 1)`.
- The dish picker hides `kind == "drink"`. Tea goes through the tea question, not items.

Two of the 19:
```json
[
  {"id": 1, "name_en": "Rice", "name_kn": "ಅನ್ನ", "serving_en": "1 cup cooked", "serving_kn": "1 ಕಪ್ ಅನ್ನ", "kind": "staple", "iron_mg": 0.4,
   "ingredients": [
     {"food_id": 1, "name_en": "Rice (raw, milled)", "name_kn": "ಅಕ್ಕಿ", "ifct_name": "Rice, raw, milled (Oryza sativa)", "grams": 60.0,
      "iron_mg_per_100g": 0.65, "ifct_code": "A015", "ifct_page": "113 (PDF 151)", "note": null}]},
  {"id": 16, "name_en": "Roasted chana", "name_kn": "ಹುರಿಗಡಲೆ", "serving_en": "1 handful", "serving_kn": "1 ಹಿಡಿ", "kind": "snack", "iron_mg": 1.8,
   "ingredients": [
     {"food_id": 9, "name_en": "Bengal gram dal", "name_kn": "ಕಡಲೆ ಬೇಳೆ", "ifct_name": "Bengal gram, dal (Cicer arietinum)", "grams": 30.0,
      "iron_mg_per_100g": 6.08, "ifct_code": "B001", "ifct_page": "115 (PDF 153)",
      "note": "IFCT 2017 lists no roasted Bengal gram, so the raw Bengal gram dal value (B001) is used."}]}
]
```

All dishes: id → name_en (kind, serving_en) = iron_mg per serving.

| id | Dish | Kind | Serving | Iron (mg) |
|---|---|---|---|---|
| 1 | Rice | staple | 1 cup cooked | 0.4 |
| 2 | Ragi mudde | staple | 1 ball | 3.7 |
| 3 | Chapati | staple | 2 chapatis | 2.5 |
| 4 | Idli | staple | 2 idlis | 1.0 |
| 5 | Dosa | staple | 1 dosa | 0.9 |
| 6 | Avalakki | staple | 1 plate | 2.7 |
| 7 | Uppittu | staple | 1 plate | 1.6 |
| 8 | Sambar | curry | 1 bowl | 1.3 |
| 9 | Rasam | curry | 1 bowl | 0.5 |
| 10 | Dal | curry | 1 bowl | 1.2 |
| 11 | Cabbage palya | side | ½ cup | 0.3 |
| 12 | Potato palya | side | ½ cup | 0.6 |
| 13 | Soppu palya | side | 1 cup | 4.6 |
| 14 | Huruli saaru | curry | 1 bowl | 2.7 |
| 15 | Kadale usli | side | 1 cup | 2.7 |
| 16 | Roasted chana | snack | 1 handful | 1.8 |
| 17 | Boiled egg | side | 1 egg | 0.9 |
| 18 | Ellu unde | snack | 1 ball | 2.7 |
| 19 | Tea | drink | 1 glass | 0.1 |

### GET /api/demo-photos
**200:** each object in `db/demo/photos.json` (in file order), plus `url`.
```json
[
  {"key": "lunch_rice", "meal_type": "lunch", "title_en": "Lunch: rice meal", "title_kn": "ಮಧ್ಯಾಹ್ನದ ಊಟ: ಅನ್ನ ಸಾಂಬಾರ್",
   "author": "ManasaRao", "licence": "CC BY-SA 4.0", "licence_url": "https://creativecommons.org/licenses/by-sa/4.0",
   "source_url": "https://commons.wikimedia.org/wiki/File:A_traditional_south_Indian_home_cooked_meal.jpg",
   "credit": "Photo: ManasaRao, Wikimedia Commons, CC BY-SA 4.0 (resized)", "url": "/api/demo-photos/lunch_rice.jpg"},
  {"key": "breakfast_idli", "meal_type": "breakfast", "title_en": "Breakfast: idli and coffee", "title_kn": "ತಿಂಡಿ: ಇಡ್ಲಿ ಮತ್ತು ಕಾಫಿ",
   "author": "Contrapunctus-1", "licence": "CC BY-SA 4.0", "licence_url": "https://creativecommons.org/licenses/by-sa/4.0",
   "source_url": "https://commons.wikimedia.org/wiki/File:Idli-sambar_and_coffee_at_Udupi_Upahar,_Wilson_Garden,_Bangalore_(2025-09-19).jpg",
   "credit": "Photo: Contrapunctus-1, Wikimedia Commons, CC BY-SA 4.0 (resized)", "url": "/api/demo-photos/breakfast_idli.jpg"},
  {"key": "ragi_mudde", "meal_type": "lunch", "title_en": "Lunch: ragi mudde", "title_kn": "ಮಧ್ಯಾಹ್ನದ ಊಟ: ರಾಗಿ ಮುದ್ದೆ",
   "author": "Vsigamany", "licence": "CC BY-SA 4.0", "licence_url": "https://creativecommons.org/licenses/by-sa/4.0",
   "source_url": "https://commons.wikimedia.org/wiki/File:RAGI_MUDDE.JPG",
   "credit": "Photo: Vsigamany, Wikimedia Commons, CC BY-SA 4.0 (resized)", "url": "/api/demo-photos/ragi_mudde.jpg"}
]
```
The frontend shows `credit` under each thumbnail and under the meal photo when `photo_url` is a demo photo.

### GET /api/demo-photos/{key}.jpg
- **200:** `image/jpeg`, the bytes of `db/demo/{key}.jpg`.
- **404** `{"detail": "Unknown demo photo."}` if the key is not in `photos.json`. Never build a path from an unchecked key.

### POST /api/meals
**Request:** `multipart/form-data` with exactly one of these:
- `photo`: a file, JPEG/PNG/WEBP by magic bytes, ≤ 4 MB.
- `demo_photo`: a key, sent as a text field.

Optional `meal_type`: `breakfast`|`lunch`|`dinner`, default `lunch`. The frontend sends the demo photo's `meal_type`.

```
demo_photo=lunch_rice
meal_type=lunch
```

**Flow:**
1. Validate.
2. Call `ask_json` (no DB write while it runs).
3. If the answer is None: save with `items: []` and `ai_source: "unavailable"`.
4. If `is_food` is false: 422.
5. Otherwise:
   - Merge duplicate `dish_id`s (sum servings, cap 3, keep the max confidence).
   - Drop `kind == "drink"` dishes from items.
   - Set `had_tea_coffee = true` if a drink dish was listed or `drink` is `tea`/`coffee`, otherwise null.
6. Insert the meal (`photo` bytes for an upload, `demo_photo` key for a demo) and its items. `confirmed = 0`.

**201:** `MealOut`. This is the main demo, `lunch_rice` with no key (cache hit):
```json
{
  "id": 7, "person_id": 1, "created_at": "2026-12-07T11:02:15+05:30", "meal_type": "lunch",
  "photo_url": "/api/demo-photos/lunch_rice.jpg",
  "items": [
    {"dish_id": 1, "name_en": "Rice", "name_kn": "ಅನ್ನ", "servings": 1.5, "serving_en": "1 cup cooked", "serving_kn": "1 ಕಪ್ ಅನ್ನ", "iron_mg": 0.6, "confidence": 0.9},
    {"dish_id": 8, "name_en": "Sambar", "name_kn": "ಸಾಂಬಾರ್", "servings": 1.0, "serving_en": "1 bowl", "serving_kn": "1 ಬಟ್ಟಲು", "iron_mg": 1.3, "confidence": 0.85},
    {"dish_id": 9, "name_en": "Rasam", "name_kn": "ಸಾರು", "servings": 1.0, "serving_en": "1 bowl", "serving_kn": "1 ಬಟ್ಟಲು", "iron_mg": 0.5, "confidence": 0.8},
    {"dish_id": 10, "name_en": "Dal", "name_kn": "ಬೇಳೆ", "servings": 0.5, "serving_en": "1 bowl", "serving_kn": "1 ಬಟ್ಟಲು", "iron_mg": 0.6, "confidence": 0.6}
  ],
  "unknown": ["beans palya", "papad", "cucumber raita", "chutney powder", "green chutney"],
  "had_tea_coffee": null,
  "iron_mg": 2.9, "target_mg": 9.7, "pct": 30, "level": "low",
  "swaps": [
    {"id": 1, "kind": "replace", "from_dish_id": 1, "to_dish_id": 2, "title_en": "Swap rice for ragi mudde", "title_kn": "ಅನ್ನದ ಬದಲು ರಾಗಿ ಮುದ್ದೆ",
     "cost_note_en": "Costs about the same", "cost_note_kn": "ಖರ್ಚು ಸುಮಾರು ಅಷ್ಟೇ", "gain_mg": 5.0},
    {"id": 4, "kind": "replace", "from_dish_id": 9, "to_dish_id": 14, "title_en": "Swap rasam for huruli saaru", "title_kn": "ಸಾರಿನ ಬದಲು ಹುರುಳಿ ಸಾರು",
     "cost_note_en": "Horse gram is a low-cost pulse", "cost_note_kn": "ಹುರುಳಿ ಕಡಿಮೆ ಬೆಲೆಯ ಕಾಳು", "gain_mg": 2.2},
    {"id": 6, "kind": "add", "from_dish_id": null, "to_dish_id": 16, "title_en": "Add a handful of roasted chana (hurigadale)", "title_kn": "ಒಂದು ಹಿಡಿ ಹುರಿಗಡಲೆ ಸೇರಿಸಿ",
     "cost_note_en": "A few rupees", "cost_note_kn": "ಕೆಲವೇ ರೂಪಾಯಿ", "gain_mg": 1.8}
  ],
  "tips": [
    {"key": "vitc", "text_en": "Add lemon, amla, guava or tomato. Vitamin C helps your body take in iron.",
     "text_kn": "ನಿಂಬೆ, ನೆಲ್ಲಿಕಾಯಿ, ಸೀಬೆ ಅಥವಾ ಟೊಮೇಟೊ ಸೇರಿಸಿ. ವಿಟಮಿನ್ ಸಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.", "source": "General nutrition guidance"}
  ],
  "ai_source": "cache", "confirmed": false,
  "source_note_en": "Iron values are approximate, from IFCT 2017 (NIN-ICMR) and standard home recipes.",
  "source_note_kn": "ಅಂದಾಜು ಮೌಲ್ಯಗಳು, IFCT 2017 (NIN-ICMR) ಮತ್ತು ಸಾಮಾನ್ಯ ಮನೆ ಅಡುಗೆ ಆಧಾರಿತ."
}
```

**`MealOut` field notes:**
- **items:** ordered by `dish_id`.
- **confidence:** null for items added or changed by hand.
- **photo_url:**
  - `/api/demo-photos/{key}.jpg` for a demo photo
  - `/api/meals/{id}/photo` for an upload
  - null for the seeded week
- **had_tea_coffee:** true, false or null (null means not asked yet, so the UI shows the tea question).
- **confirmed:** a JSON bool.

**The other demo photos (no key, cache hit):**

**`breakfast_idli`** (`meal_type` breakfast):
- **Items:** Idli 1.0 (1.0 mg, confidence 0.8) and Sambar 1.0 (1.3 mg, confidence 0.85).
- **Unknown:** `["coconut chutney"]`.
- **Tea/coffee:** `had_tea_coffee: true`, because the photo has coffee.
- **Iron:** `iron_mg` 2.2, `pct` 23, `low`.
- **Swaps:** id 5 "Try ragi mudde instead of idli" +2.7, then id 6 chana +1.8.
- **Tips:** `tea` then `vitc`.

**`ragi_mudde`** (`meal_type` lunch):
- **Items:** Ragi mudde 3.0 (11.1 mg, confidence 0.9). The photo has 4 balls, capped at 3.
- **Unknown:** `["chicken curry", "curd"]`.
- **Tea/coffee:** `had_tea_coffee: null`.
- **Iron:** `iron_mg` 11.1, `pct` 114, `good`.
- **Swaps:** id 6 chana +1.8.
- **Tips:** `vitc`.

**AI unavailable** (an upload with no key and no cache, or a Gemini failure):
- 201 with `items: []`, `unknown: []`, `iron_mg: 0.0`, `pct: 0`, `level: "low"`, `swaps: []`, `tips: []`, `ai_source: "unavailable"`.
- The frontend opens the dish picker with the message "Couldn't read the photo automatically. Pick what's on your plate."

**Errors:**

| Status | detail | When |
|---|---|---|
| 422 | `Send exactly one of photo or demo_photo.` | Neither or both |
| 422 | `meal_type must be breakfast, lunch or dinner.` | Bad `meal_type` |
| 422 | `That doesn't look like a meal. Try another photo.` | AI says `is_food: false` (nothing saved) |
| 415 | `Photo must be a JPEG, PNG or WEBP image.` | Magic bytes are not `FFD8FF` / `89504E47` / `RIFF....WEBP` |
| 413 | `Photo is too large (max 4 MB).` | Over 4 × 1024 × 1024 bytes |
| 404 | `Unknown demo photo.` | Key not in `photos.json` |

**Identify prompt and validator:**

`IDENTIFY_PROMPT`, exactly as in the plan:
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

`valid_identify(d)` returns true only if all of these hold:
- `is_food` is a bool.
- `items` is a list. Each item's `dish_id` is a known dish id, `servings` is in {0.5, 1, 1.5, 2, 2.5, 3}, and `confidence` is a number from 0 to 1.
- `unknown` is a list of ≤ 6 strings, each ≤ 40 chars.
- `drink` is one of `tea`, `coffee`, `none` or `unsure`.

### GET /api/meals/{id}
- **200:** `MealOut`.
- **404:** `{"detail": "Meal not found."}`

### GET /api/meals/{id}/photo
- **Upload:** 200 with the stored bytes, `Content-Type` from magic bytes (jpeg/png/webp).
- **Demo meal:** 307 redirect to `/api/demo-photos/{key}.jpg`.
- **404** `Meal not found.` for an unknown meal, and **404** `No photo for this meal.` for a seeded meal.

### PUT /api/meals/{id}
This is the human confirm and fix step, and it also answers the tea question.

**Request JSON:**
```json
{"items": [{"dish_id": 1, "servings": 1.5}, {"dish_id": 8, "servings": 1}, {"dish_id": 9, "servings": 1}, {"dish_id": 10, "servings": 0.5}], "had_tea_coffee": true}
```
- **had_tea_coffee:** required. true, false, or null for "not answered".
- **items:** optional.
  - If omitted, the items stay as they are. The tea answer alone is `{"had_tea_coffee": true}`.
  - If present, it replaces all items: duplicates are merged (sum servings, cap 3) and `[]` is allowed.
  - **confidence:** an item whose `dish_id` and `servings` both match an existing item keeps its confidence. Any other item gets null.

**What the backend sets:** `confirmed = true`. `ai_source` becomes `manual` if it was `unavailable`; otherwise it is unchanged.

**200:** `MealOut`, recomputed. Here is the main demo after tapping **Yes** to tea, showing only the fields that change:
```json
{"id": 7, "had_tea_coffee": true, "confirmed": true, "ai_source": "cache", "iron_mg": 2.9, "pct": 30, "level": "low",
 "tips": [
   {"key": "tea", "text_en": "Tea and coffee block iron. Have them 1 hour before or after meals, not with them.",
    "text_kn": "ಟೀ, ಕಾಫಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳುವುದನ್ನು ತಡೆಯುತ್ತವೆ. ಊಟಕ್ಕೆ ಒಂದು ಗಂಟೆ ಮುಂಚೆ ಅಥವಾ ನಂತರ ಕುಡಿಯಿರಿ.",
    "source": "ICMR-NIN Dietary Guidelines for Indians, 2024"},
   {"key": "vitc", "text_en": "Add lemon, amla, guava or tomato. Vitamin C helps your body take in iron.",
    "text_kn": "ನಿಂಬೆ, ನೆಲ್ಲಿಕಾಯಿ, ಸೀಬೆ ಅಥವಾ ಟೊಮೇಟೊ ಸೇರಿಸಿ. ವಿಟಮಿನ್ ಸಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
    "source": "General nutrition guidance"}]}
```

**Errors:**

| Status | detail |
|---|---|
| 404 | `Meal not found.` |
| 422 | `Unknown dish id: {id}.` |
| 422 | `Servings must be 0.5 to 3 in steps of 0.5.` |
| 422 | `Tea and coffee go in had_tea_coffee, not items.` (a `kind == "drink"` dish) |

### GET /api/persons/1/week
Returns the last 7 meals **that have at least one item**, newest first (`ORDER BY created_at DESC, id DESC`). `level` uses the meal maths above. Any other person id returns **404** `{"detail": "Person not found."}`.

**200:** this is after the main demo meal (id 7). Right after a reset it shows meals 6..1 with `low_count` 5 and `total` 6.
```json
{
  "person": {"id": 1, "name": "Savitha", "name_kn": "ಸವಿತಾ", "age": 32, "area": "Peenya, Bengaluru", "area_kn": "ಪೀಣ್ಯ, ಬೆಂಗಳೂರು",
             "occupation": "Tailor, garment unit", "occupation_kn": "ಟೈಲರ್, ಗಾರ್ಮೆಂಟ್ ಕಾರ್ಖಾನೆ", "synthetic": true},
  "meals": [
    {"meal_id": 7, "created_at": "2026-12-07T11:02:15+05:30", "meal_type": "lunch", "iron_mg": 2.9, "level": "low"},
    {"meal_id": 6, "created_at": "2026-12-06T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 6.5, "level": "fair"},
    {"meal_id": 5, "created_at": "2026-12-05T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 2.7, "level": "low"},
    {"meal_id": 4, "created_at": "2026-12-04T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 1.8, "level": "low"},
    {"meal_id": 3, "created_at": "2026-12-03T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 3.6, "level": "low"},
    {"meal_id": 2, "created_at": "2026-12-02T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 1.7, "level": "low"},
    {"meal_id": 1, "created_at": "2026-12-01T13:00:00+05:30", "meal_type": "lunch", "iron_mg": 2.1, "level": "low"}
  ],
  "low_count": 6, "total": 7,
  "summary_en": "6 of your last 7 meals were low in iron",
  "summary_kn": "ನಿಮ್ಮ ಕೊನೆಯ 7 ಊಟಗಳ ಪೈಕಿ 6 ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇತ್ತು"
}
```

### POST /api/persons/1/hb-check
**Request:**
```json
{"tired": true, "breathless": true, "heavy_periods": false}
```
All three fields are required bools. A missing field gives FastAPI's 422. Any other person id returns 404 `Person not found.`

**200:** for the request above, after the main demo meal:
```json
{
  "level": "strongly_suggest",
  "title_en": "Get a haemoglobin (Hb) test soon",
  "title_kn": "ಬೇಗ ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ",
  "body_en": "Your meals may be low in iron. Tiredness has many causes, and only a blood test can tell if your iron is low. Hb tests are free at government health centres. This app does not diagnose.",
  "body_kn": "ನಿಮ್ಮ ಊಟದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇರಬಹುದು. ಸುಸ್ತಿಗೆ ಹಲವು ಕಾರಣಗಳಿವೆ; ರಕ್ತ ಪರೀಕ್ಷೆಯಿಂದ ಮಾತ್ರ ತಿಳಿಯುತ್ತದೆ. ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ Hb ಪರೀಕ್ಷೆ ಉಚಿತ. ಈ ಆ್ಯಪ್ ರೋಗ ನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ.",
  "reasons_en": ["6 of your last 7 meals were low in iron (IronPlate estimate)", "Tired most days", "Breathless on stairs"],
  "reasons_kn": ["ಕೊನೆಯ 7 ಊಟಗಳ ಪೈಕಿ 6 ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ (IronPlate ಅಂದಾಜು)", "ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು", "ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆ"],
  "nurse_card": {
    "lines_en": ["Name: Savitha (synthetic demo persona)", "Asking for: haemoglobin (Hb) test",
                 "Why: 6 of your last 7 meals were low in iron (IronPlate estimate); Tired most days; Breathless on stairs",
                 "From the IronPlate app. Not a diagnosis."],
    "lines_kn": ["ಹೆಸರು: ಸವಿತಾ (ಕಾಲ್ಪನಿಕ ಡೆಮೊ ವ್ಯಕ್ತಿ)", "ಬೇಕಾಗಿರುವುದು: ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ",
                 "ಕಾರಣ: ಕೊನೆಯ 7 ಊಟಗಳ ಪೈಕಿ 6 ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ (IronPlate ಅಂದಾಜು); ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು; ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆ",
                 "IronPlate ಆ್ಯಪ್ ಮೂಲಕ. ಇದು ರೋಗ ನಿರ್ಣಯವಲ್ಲ."]
  }
}
```

### POST /api/demo/reset
- **Request:** none.
- **200:** `{"ok": true}`. It calls `seed.main()`, which rebuilds the DB and reloads the demo AI cache.

## Demo script numbers (what the presenter sees)

| Step | Screen |
|---|---|
| Home | "This week" strip shows 6 seeded meals: 5 low, 1 fair |
| Pick "Lunch: rice meal" | The chips are Rice ×1.5, Sambar, Rasam, Dal ×½. A "Not counted" line lists beans palya, papad, cucumber raita, chutney powder, green chutney. The bar reads **≈2.9 mg of ~10 mg · Low**. |
| Tea question → Yes | The tea tip appears above the vitamin C tip |
| Swap cards | Ragi mudde +5.0 · Rasam → huruli saaru +2.2 · Roasted chana +1.8 |
| Tap ragi + chana | **With your swaps: ≈9.7 mg · Good** (100%) |
| This week | "6 of your last 7 meals were low in iron" |
| Hb check (tired + breathless) | `strongly_suggest`, then the nurse card |

## AI cache and the honest label

- `seed.main()` loads every row of `db/demo_ai_cache.json` into `ai_cache`. The key is `ai.cache_key("identify", [dish_list_json(con).encode(), photo_bytes])`, which is exactly what `ask_json` computes.
- **Right now the 3 rows have `"placeholder": true`.** The database agent wrote them by looking at each photo, with no Gemini key at build time. `seed.py` prints a WARNING on every run while placeholders remain.
- **Decided (backend):** the UI labels `ai_source == "cache"` as **"Saved demo answer"**, never "Gemini" or "AI: Gemini (cached)" (the plan's label is dropped). Only `ai_source == "gemini"` (a live call in this request) may say "AI: Gemini". See the AI source labels table. Running the dump at h13 (`"placeholder": false` answers) is still worth doing, but the label does not depend on it.
- After a real dump, check that `lunch_rice` still gives Rice 1.5 servings. With Rice 1.0, ragi plus chana only reaches ≈7.9 mg (Fair). In that case the presenter also taps the huruli saaru swap (≈10.1 mg, Good).

## Environment variables

Templates: `app/backend/.env.example`, `app/frontend/.env.example`. Never commit `.env` files.

| Name | Side | Example | Notes |
|---|---|---|---|
| `GEMINI_API_KEY` | backend | (secret) | Optional. Without it, the app runs on the demo cache plus the manual picker. Set it in the Render dashboard only. |
| `GEMINI_MODEL` | backend | `gemini-3.5-flash-lite` | `ai.py` default |
| `CORS_ORIGINS` | backend | `https://ironplate.vercel.app` | Comma-separated. The default is `*`. |
| `DB_PATH` | backend | `/tmp/ironplate.db` | Optional. The default is `backend/db/app.db` (gitignored). Tests use a temp dir. |
| `RESEED` | backend | `1` | Rebuilds the demo DB on every boot (Render's disk is wiped anyway) |
| `PORT` | backend | set by Render | Used by `render.yaml` |
| `VITE_API_URL` | frontend | `https://ironplate-api.onrender.com` | Backend origin, **without** `/api` (`api.js` adds it) |
| `VITE_USE_MOCK` | frontend | `false` | `true` uses `mock.js` (copy the examples above) |
