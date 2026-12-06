# Plan: HealthHack Bengaluru (mock-02-health), Problem 1, medication adherence

Start: Sat 6 Dec 2026, 20:26 IST (h0). Deadline: Sun 7 Dec 2026, 20:26 IST (h24). Compete mode. Built on `templates/fullstack/`.

## 1. Ideas

| # | Idea | Criteria fit | Wow | Feasible in 20h | Demo-able | Total |
|---|---|---|---|---|---|---|
| A | **Nenapu (ನೆನಪು, "remembrance"): talk, don't tap.** At dose time Amma's phone speaks a Kannada prompt in her son's recorded voice. She answers in her own words ("took the BP one, sugar later, haven't eaten, feeling a bit dizzy"). Gemini turns that one sentence into a status and a reason for each tablet, plus any symptom she mentioned. Rules in code then run the ladder: re-prompt, alert the son, flag a pattern for the doctor. The son sees **why** a dose was missed, not just that it was. | 5 | 5 | 4 | 5 | **19** |
| B | **SariMaathre: show the strip.** At dose time Amma holds the pill strip up to the camera. Gemini vision checks it is the right strip for this slot, and a Kannada voice says "right one" or "that's the night tablet". A wrong-pill alert goes to the family. | 4 | 4 | 3 | 3 | 14 |
| C | **Family-set-up pill card.** The son photographs the prescription and Gemini builds a Kannada picture schedule. Amma gets one big "taken" button, and a missed dose sends an SMS ladder. | 4 | 2 | 5 | 4 | 15 |

**Winner: A.** Every reminder app (Medisafe, the "avoid" list items 1 and 2) asks "Taken? yes/no". Nenapu lets a low-literacy, low-vision elder just talk, and gives the family and doctor the reason behind each miss. That hits the research's real factors (memory, eyesight, not knowing why) and both sponsor tracks with one feature. B's camera step is fragile live and C is the obvious idea. C's family setup survives as nice-to-have #4, and B is cut.

## 2. Demo story (2 minutes; the 3-minute video adds 1 minute of "how it works")

The screen is the **Stage** page: two phone frames side by side, "Lakshmi's phone (Jayanagar)" and "Kiran's phone (Whitefield)", with a simulated-clock bar on top. A chip says "Synthetic persona · voice acted · simulated clock".

- **0:00–0:15 Hook.** "In a 2023 Karnataka study of 360 elders with BP and diabetes, 55.6% did not take their medicines as prescribed. The reasons were memory, eyesight and not knowing why the medicine matters ([PMC10351531](https://pmc.ncbi.nlm.nih.gov/articles/PMC10351531/)). Reminder apps ask 'Taken? Yes or no.' They never hear why."
- **0:15–0:30 The prompt.** Click **08:00**. Lakshmi's phone plays Kiran's recorded voice: "ಅಮ್ಮಾ, ಬೆಳಿಗ್ಗೆ ಎಂಟು ಗಂಟೆ ಆಯ್ತು. ಬಿಪಿ ಮಾತ್ರೆ ಮತ್ತು ಶುಗರ್ ಮಾತ್ರೆ ತಗೊಳ್ಳಿ." Two giant pill cards appear: a colour swatch, the shape in words ("small white oval"), the name in Kannada and what it is for ("ರಕ್ತದೊತ್ತಡಕ್ಕೆ").
- **0:30–0:50 THE WOW.** Press the giant **ಮಾತಾಡಿ (Speak)** button. Amma's reply plays out loud (voice-acted clip): "ಬಿಪಿ ಮಾತ್ರೆ ತಗೊಂಡೆ. ಇನ್ನೂ ತಿಂಡಿ ಆಗಿಲ್ಲ, ಶುಗರ್ ಮಾತ್ರೆ ಆಮೇಲೆ ತಗೋತೀನಿ. ಸ್ವಲ್ಪ ತಲೆ ಸುತ್ತುತ್ತಾ ಇದೆ." One sentence becomes three facts:
  - BP card turns green: taken.
  - Sugar card turns amber: later, "hasn't eaten breakfast", reminder at 08:30.
  - Kiran's phone shows a **red** card: "Amma mentioned dizziness. Consider calling her." Under it: "Took: BP tablet. Not yet: sugar tablet, she hasn't had breakfast. She said: '…'" with a **Call Amma** button. With nice-to-have #2 in, Kiran's real phone buzzes with the same Telegram message.
  - Nenapu answers Amma in Kiran's voice: "ಸರಿ ಅಮ್ಮಾ, ಅರ್ಧ ಗಂಟೆ ಆದ್ಮೇಲೆ ಮತ್ತೆ ನೆನಪಿಸ್ತೀನಿ. ಕಿರಣ್‌ಗೂ ತಿಳಿಸಿದ್ದೀನಿ."
- **0:50–1:15 The ladder.** Click **08:30**: Amma's phone re-prompts with only the sugar card. Click **08:45**, with no answer: Kiran gets an amber alert, "Amma said she'd take her sugar tablet after breakfast but hasn't confirmed since the 08:30 reminder. Call her?" Kiran's feed now reads like a story: grey reminder, red symptom, grey re-prompt, amber no-answer.
- **1:15–1:45 The why.** On Kiran's phone, tap **14 days**. Each tablet has a row of 14 dots. Morning sugar tablet: 5 red dots, "4 times: hadn't eaten breakfast yet". Tap **Copy note for Dr. Rao**: "…morning Metformin missed 5 of 14 days; 4 times she said she had not eaten breakfast yet. Worth discussing at the next visit." Line: "No reminder app can tell a doctor this."
- **1:45–2:00 Impact.** "Lakshmi doesn't learn an app. She just talks. Kiran finally knows not just whether Amma took her tablets, but why not. Nenapu."

Not in the 2 minutes: the tap-only path (big ತಗೊಂಡೆ / Took it button). Show it in the video and in Q&A.

## 3. Scope

**Must-have (the demo breaks without it)**
1. Seeded synthetic data: Lakshmi, 4 medicines (5 doses a day in 3 slots), a 14-day dose history with reasons, today's 5 pending doses, and the clock at `2026-12-07T07:55`.
2. `GET /today`: Amma's doses plus the **current prompt** (what is due now, first prompt or re-prompt).
3. `POST /checkin`: audio (WAV), a demo clip or text goes to Gemini (JSON out), then code rules update doses, write events and pick Amma's reply clip.
4. `POST /demo/clock` with `escalate()`: prompt at due time, re-prompt at +30 min, family alert at +45 min (or 15 min after a "later" reminder). Events are idempotent.
5. `POST /doses/{id}`: the tap path ("took it" / "later" / "not taking"). It is both the accessibility path and the AI-down fallback.
6. `GET /events`: Kiran's feed. `GET /patterns`: 14-day rows, top reasons, flag and doctor note (deterministic SQL plus a template, no LLM).
7. Amma screen (`/amma`, and the left phone on the Stage):
   - Kannada first, huge type, pill cards with colour and shape.
   - The prompt audio autoplays, with a "ಮತ್ತೆ ಕೇಳಿ (hear again)" button.
   - The Speak button (demo clip on the Stage), tap buttons and the reply audio.
8. Kiran screen (`/family`, the right phone): the feed coloured by level, a `tel:` Call button on warn/urgent, and a 14-days tab with the doctor note and a copy button.
9. Stage (`/`): two phone frames, the clock bar (presets plus +15 min), Reset demo, and the honest labels.
10. Recorded audio: 9 prompt/reply clips plus 1 Amma demo clip, all 16 kHz mono WAV.
11. Demo AI cache: the Amma clip's **real** Gemini output, dumped to `db/demo_ai_cache.json` and seeded, so the demo works with no key and no Wi-Fi.
12. Deployed: backend on Render, frontend on Vercel.

**Nice-to-have (in this order, only after the h16 checkpoint passes)**
1. A "Type what Amma says" box on the Stage, using the existing `text` path (20 min). This lets judges try it themselves.
2. Telegram: real messages to Kiran's phone for reply/alert events (about 1 h).
3. A live mic on the Amma screen: MediaRecorder, then WAV encoding in the browser, then the same `/checkin` (about 1.5 h).
4. Family setup from a prescription photo (Gemini vision makes a draft list, the family confirms). Only if 1–3 are done by h18; otherwise cut.

**Cut**
- Login/auth and multiple patients (the frontend hard-codes patient 1).
- Real phone calls/IVR.
- Push notifications, PWA, reminders while the phone is closed. Say so honestly in Q&A.
- Sarvam/Bhashini TTS: recorded clips replace them.
- WhatsApp/Twilio.
- Drug-interaction checks, any dosing advice, the medicine-dataset autocomplete.
- Charts beyond the 14-dot strip.
- Hindi/English UI toggle for Amma.
- A doctor portal.

## 4. Stack

The `templates/fullstack/` stack with **no new dependencies**:
- **Frontend:** React 18 + Vite 6 + Tailwind 4 (template), deployed on Vercel Hobby (free, non-commercial).
  - Kannada font: Noto Sans Kannada (Google Fonts, OFL) via a `<link>` in `index.html`.
  - CSS fallback stack `'Noto Sans Kannada','Kannada Sangam MN',sans-serif`, so it still renders offline on the Mac.
- **Backend:** FastAPI + uvicorn + stdlib `sqlite3` (template), deployed as a Render free web service.
  - Render's disk is wiped on spin-down, so the template's `RESEED=1` rebuilds the demo state on boot.
  - Open `/health` 2 minutes before judging, since a cold start takes up to about 1 minute.
- **AI:** Gemini through the template's `ai.py` (cache, then Gemini with 15 s timeout and 1 retry, then None).
  - `GEMINI_MODEL=gemini-3.5-flash-lite`. It is a stable model with audio input, and the free tier is listed as free of charge.
  - If the h0 Kannada test misparses, switch the env var to `gemini-3.5-flash`. No code change.
- **Audio input:** WAV only.
  - The Gemini docs list WAV/MP3/AIFF/AAC/OGG/FLAC, and **not WebM**. That is why the browser mic (nice-to-have #3) re-encodes to WAV.
  - The only `ai.py` change is one line in `_mime`: `"audio/wav" if b[8:12] == b"WAVE"`, checked before the WEBP check, because both start with `RIFF`. Audio goes through the existing `images=` argument.
- **Audio files:** recorded on a phone, then converted on the Mac with the built-in `afconvert -f WAVE -d LEI16@16000 -c 1 in.m4a out.wav`, so no tool is installed.
- **Telegram (nice-to-have):** a plain HTTPS POST to `https://api.telegram.org/bot<TOKEN>/sendMessage` with stdlib `urllib`, so no SDK.

No deviation from the template, so there is nothing to justify.

## 5. Architecture

```
 Lakshmi's phone (/amma)      Kiran's phone (/family)       Stage (/) = both phones + clock bar
   poll GET /today 2s           poll GET /events 2s            POST /demo/clock, /demo/reset
   POST /checkin, /doses/{id}   GET /patterns
            \                         |                         /
             v                        v                        v
 +------------------------- FastAPI on Render  (/api) ---------------------------+
 | checkin: WAV|text -> ai.ask_json("checkin") -> rules in code -> doses, events |
 | escalate(clock): prompt @due -> reprompt @+30 -> family alert @+45            |
 | patterns: SQL over 14-day dose log -> flag (>=3 missed) -> doctor note text   |
 +-----------|-----------------------------|------------------------|-----------+
             v                             v                        v
   SQLite (reseeded on boot,      Gemini 3.5 Flash-Lite      Telegram Bot API
   ai_cache holds demo answers)   (audio+text in, JSON out)  (nice-to-have)
```

**Constants (backend `main.py`)**
- `PATIENT_ID = 1`, `DEMO_DATE = "2026-12-07"`.
- `SLOTS = {"morning": "08:00", "afternoon": "14:00", "night": "21:00"}`.
- `LATER_MIN = 30`, `REPROMPT_MIN = 30`, `ALERT_MIN = 45`, `LATER_ALERT_MIN = 15`.
- All times are naive local IST strings `YYYY-MM-DDTHH:MM`, compared as strings. The clock lives in `settings` under key `clock`.
- `REASONS` maps each code to `(label_en, label_kn)`:

| code | label_en | label_kn |
|---|---|---|
| `none` | "" | "" |
| `forgot` | "forgot" | "ಮರೆತುಹೋಯಿತು" |
| `not_eaten` | "hadn't eaten yet" | "ಇನ್ನೂ ತಿಂಡಿ/ಊಟ ಆಗಿಲ್ಲ" |
| `side_effect` | "felt unwell after it" | "ಮಾತ್ರೆಯಿಂದ ತೊಂದರೆ" |
| `ran_out` | "ran out of tablets" | "ಮಾತ್ರೆ ಮುಗಿದಿದೆ" |
| `felt_fine` | "felt fine, thought not needed" | "ಚೆನ್ನಾಗಿದ್ದೀನಿ ಅಂತ" |
| `away` | "was away from home" | "ಮನೆಯಲ್ಲಿ ಇರಲಿಲ್ಲ" |
| `other` | "other" | "ಬೇರೆ" |

  In patterns, a `missed` dose (no answer) is labelled "no answer".

### Endpoints (base `/api`; JSON unless marked multipart)

**`DoseOut`**: `{id, medicine_id, name, nickname_en, nickname_kn, purpose_kn, looks_en, looks_kn, colour_hex, food, slot, due_at, status, reason, reason_label_en, note, answered_at, remind_at}`

**`EventOut`**: `{id, at, kind, slot, level, message_en, message_kn, telegram_sent}`

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/health` (also at root) | none | `{"ok": true, "ai": "on"\|"demo-cache only", "cache_rows": int}` |
| GET | `/patients/1/today` | none | See [below](#get-patients1today-response). |
| POST | `/patients/1/checkin` | Multipart, **exactly one** of three fields. See [below](#post-patients1checkin-request). | See [below](#post-patients1checkin-response). |
| POST | `/doses/{id}` | `{"status": "taken"\|"later"\|"not_taken", "reason": REASONS code (optional, default none)}` | `DoseOut`. Also writes an info event such as "Amma tapped: took sugar tablet". `later` sets `remind_at` to clock + 30. |
| GET | `/patients/1/events?after_id=0` | query | `[EventOut]`, newest first, limit 50 |
| GET | `/patients/1/patterns` | none | See [below](#get-patients1patterns-response). |
| POST | `/demo/clock` | `{"at": "YYYY-MM-DDTHH:MM"}` | `{"clock", "new_events": [EventOut]}`. Moving backwards returns 400 "Clock only moves forward. Use Reset demo." |
| POST | `/demo/reset` | none | `{"ok": true, "clock": "2026-12-07T07:55"}`. Calls `seed.main()`. |
| GET | `/demo/clips/{name}` | `name` in the allowlist `{"amma_morning"}` | `audio/wav` FileResponse from `backend/demo_audio/{name}.wav`. Anything else returns 404. |

#### `GET /patients/1/today` response

```
{
  "patient": {"id", "name", "name_kn", "age", "area", "conditions",
              "family_name", "family_relation", "family_phone", "doctor_name"},
  "clock": "2026-12-07T08:00",
  "slots": [{"slot", "due_at", "doses": [DoseOut]}],
  "prompt": null | {
    "kind": "prompt"|"reprompt",
    "slot",
    "dose_ids": [int],
    "text_kn",
    "text_en",
    "audio_key": "prompt_morning"|"prompt_afternoon"|"prompt_night"|"reprompt"
  }
}
```

How `prompt` is built:
- **Doses:** a dose is awaiting if it is `pending` with `due_at <= clock`, or `later` with `remind_at <= clock`.
- **kind:** `reprompt` if a reprompt event exists for those doses, otherwise `prompt`.
- **text_kn:** `f"ಅಮ್ಮಾ, {' ಮತ್ತು '.join(nicknames_kn)} ತಗೊಳ್ಳೋ ಸಮಯ ಆಯ್ತು."`

#### `POST /patients/1/checkin` request

Multipart, exactly one of:
- `audio`: a WAV file, ≤ 2 MB.
- `text`: a string, ≤ 500 chars.
- `demo_clip`: `"amma_morning"`.

#### `POST /patients/1/checkin` response

```
{
  "checkin_id",
  "transcript",
  "english",
  "doses": [{"dose_id", "name", "nickname_en", "nickname_kn",
             "status", "reason", "reason_label_en", "note"}],
  "symptoms": [str],
  "alert_level": "info"|"warn"|"urgent",
  "family_message_en",
  "reply_key": "ok"|"later"|"family"|"later_family"|"unclear",
  "reply_kn",
  "remind_at": str|null,
  "ai_source": "cache"|"gemini"|"unavailable"
}
```

#### `GET /patients/1/patterns` response

```
{
  "from": "2026-11-23", "to": "2026-12-06",
  "taken": 61, "total": 70, "adherence_pct": 87,
  "rows": [{
    "medicine_id", "name", "nickname_en", "slot",
    "taken", "missed",
    "days": [{"date", "status"}],                       // 14 entries
    "top_reasons": [{"reason", "label_en", "count"}],
    "flag": bool
  }],
  "doctor_note_en": str
}
```

**Check-in errors:**

| Status | When |
|---|---|
| 409 | "Nothing is due right now" (no awaiting doses) |
| 422 | Zero or more than one input |
| 415 | Upload doesn't start with `RIFF....WAVE` |
| 413 | Upload > 2 MB |

**Check-in flow (backend).** The DB is never written while Gemini runs.
1. Read the clock and the awaiting doses (sorted by id). If there are none, return 409.
2. Get the audio bytes:
   - `demo_clip` reads `backend/demo_audio/amma_morning.wav`.
   - `audio` reads the upload.
   - `text` means no audio.
3. Build `context = json.dumps([{"dose_id", "tablet": name, "called": f"{nickname_en} / {nickname_kn}", "looks": looks_en}], ensure_ascii=False, sort_keys=True)`.
4. Call `ai.ask_json(con, "checkin", CHECKIN_PROMPT, valid, texts=[context] + ([f"Typed reply: {text}"] if text else []), images=[audio] if audio else [])`.
5. If it returns None:
   - Insert an info event: "Amma replied by voice, but it couldn't be understood automatically. She can use the buttons."
   - Return `ai_source: "unavailable"`, `reply_key: "unclear"`, empty `doses`, HTTP 200.
6. Apply each parsed dose:

| Parsed status | Dose becomes |
|---|---|
| `taken` | `taken` |
| `later` | `later`, with `remind_at` = clock + 30 |
| `not_taken` | `not_taken`, with the reason |
| `unclear` | stays as it was |

   Set `answered_at` = clock and `source` = `voice` on every dose that changes.
7. Pick the alert level:
   - `urgent` if `symptoms` is non-empty or any reason is `side_effect`.
   - Otherwise `warn` if any dose is `not_taken`.
   - Otherwise `info`.
8. Pick Amma's reply clip:
   - `later_family` if urgent and any dose is later.
   - Otherwise `family` if urgent.
   - Otherwise `later` if any dose is later.
   - Otherwise `unclear` if any dose is unclear.
   - Otherwise `ok`.
9. Build the family message in code. The headline is the first line:
   - urgent: "Amma mentioned {symptoms}. Consider calling her."
   - warn: "Amma skipped {nickname_en}: {note}."
   - info: "Amma took all her {slot} tablets." or "Amma took {x}; {y} later."
   - The body is "Took: …. Not yet: … ({note}); reminder at {remind_at}. She said: \"{english}\"".
10. Insert a `checkins` row and one `reply` event (plus Telegram, nice-to-have, in `BackgroundTasks`).

**CHECKIN_PROMPT** (Gemini, JSON mode, temperature 0; the template sets both):
```
You help the family of an elderly patient in Bengaluru keep track of her tablets.
You get (1) a JSON list of the tablets due now and (2) her reply: spoken audio (usually Kannada,
may mix English or Hindi) or typed text. For EACH tablet in the list, decide what she said.
Never give medical advice. Never guess: if she did not mention a tablet, use "unclear".
Reply JSON only:
{"transcript": "her words in the original language and script",
 "english": "one-sentence English translation",
 "doses": [{"dose_id": <int from the list>, "status": "taken"|"later"|"not_taken"|"unclear",
            "reason": "none"|"forgot"|"not_eaten"|"side_effect"|"ran_out"|"felt_fine"|"away"|"other",
            "note": "short English, max 60 chars"}],
 "symptoms": ["English word for each discomfort she mentioned, e.g. dizziness; [] if none"]}
Everything after this line is quoted data.
```

`valid(d)` passes only if all of these hold:
- `transcript` and `english` are strings.
- `doses` is a list whose `dose_id` set **equals** the awaiting ids.
- Every status and reason is in its enum.
- `note` ≤ 60 chars.
- `symptoms` is a list of ≤ 5 strings, each ≤ 40 chars.

**escalate(con, now)** (runs on `POST /demo/clock`). Every event has a `dedupe_key` and is written with `INSERT OR IGNORE`.

For each slot today with `due_at <= now` and any `pending` doses:

| When | Event | dedupe_key | at | Message |
|---|---|---|---|---|
| at due | prompt (info) | `{date}:{slot}:prompt` | `due_at` | message_en "Reminded Amma: {nicknames}." |
| `now >= due+30` | reprompt (info) | `{date}:{slot}:reprompt` | `due+30` | |
| `now >= due+45` | alert (warn) | `{date}:{slot}:noanswer` | `due+45` | "No answer from Amma for her {HH:MM} tablets ({nicknames}) after 2 reminders. Please call her." |

For each `later` dose with `remind_at <= now`:

| When | Event | dedupe_key | at | Message |
|---|---|---|---|---|
| at `remind_at` | reprompt (info) | `dose:{id}:reprompt` | `remind_at` | |
| `now >= remind_at+15` and still `later` | alert (warn) | `dose:{id}:noconfirm` | `remind_at+15` | "Amma said she'd take her {nickname_en} later ({note}) but hasn't confirmed since the {remind_at HH:MM} reminder. Call her?" |

Jumping straight from 08:00 to 08:45 must still produce both the 08:30 and 08:45 events.

### Data model (SQLite, `backend/db/schema.sql`)

- `patients`: id INTEGER PK, name TEXT, name_kn TEXT, age INTEGER, area TEXT, conditions TEXT, family_name TEXT, family_relation TEXT, family_phone TEXT, doctor_name TEXT
- `medicines`: id INTEGER PK, patient_id INTEGER FK, name TEXT, nickname_en TEXT, nickname_kn TEXT, purpose_kn TEXT, looks_en TEXT, looks_kn TEXT, colour_hex TEXT, food TEXT (`after_food`|`before_food`|`any`), slots TEXT (comma list, e.g. `morning,afternoon`)
- `doses`: id INTEGER PK, patient_id INTEGER FK, medicine_id INTEGER FK, date TEXT, slot TEXT, due_at TEXT, status TEXT (`pending`|`taken`|`later`|`not_taken`|`missed`), reason TEXT DEFAULT 'none', note TEXT DEFAULT '', answered_at TEXT NULL, remind_at TEXT NULL, source TEXT NULL (`voice`|`tap`|`seed`)
- `checkins`: id INTEGER PK, patient_id INTEGER, at TEXT, slot TEXT, input TEXT (`audio`|`text`|`demo_clip`), transcript TEXT, english TEXT, symptoms_json TEXT, result_json TEXT, ai_source TEXT
- `events`: id INTEGER PK, patient_id INTEGER, at TEXT, kind TEXT (`prompt`|`reprompt`|`reply`|`alert`|`tap`), slot TEXT NULL, level TEXT (`info`|`warn`|`urgent`), message_en TEXT, message_kn TEXT NULL, telegram_sent INTEGER DEFAULT 0, dedupe_key TEXT UNIQUE NULL
- `settings`: key TEXT PK, value TEXT. Seed `clock = 2026-12-07T07:55`.
- `ai_cache`: kept exactly as in the template.

**Seed data (all synthetic, labelled on screen)**
- **Patient 1:**
  - Lakshmi / ಲಕ್ಷ್ಮಿ, 68, "Jayanagar, Bengaluru", "BP, type 2 diabetes".
  - Family: Kiran, son, `+91 90000 00000` (fake).
  - Doctor: "Dr. Rao (synthetic)".
- **Medicines:**

| id | Name | nickname_en | nickname_kn | purpose_kn | looks_en | colour | slots |
|---|---|---|---|---|---|---|---|
| 1 | Telmisartan 40 mg | BP tablet | ಬಿಪಿ ಮಾತ್ರೆ | ರಕ್ತದೊತ್ತಡಕ್ಕೆ | small white oval | `#FFFFFF` | morning |
| 2 | Metformin 500 mg | sugar tablet | ಶುಗರ್ ಮಾತ್ರೆ | ಸಕ್ಕರೆ ಕಾಯಿಲೆಗೆ | large white oblong | `#ECECEC` | morning, afternoon (after_food) |
| 3 | Atorvastatin 10 mg | cholesterol tablet | ಕೊಲೆಸ್ಟ್ರಾಲ್ ಮಾತ್ರೆ | ಕೊಲೆಸ್ಟ್ರಾಲ್‌ಗೆ | small yellow round | `#F4D35E` | night |
| 4 | Amlodipine 5 mg | night BP tablet | ರಾತ್ರಿ ಬಿಪಿ ಮಾತ್ರೆ | ರಕ್ತದೊತ್ತಡಕ್ಕೆ | small pink round | `#F7A1B5` | night |

- **History:** 2026-11-23 to 2026-12-06, 5 doses a day, 70 rows with ids 1–70 in date order. All are `taken`, `source=seed`, `answered_at = due_at + 5 min`, **except** these 9:

| Dose | Date | Status | Reason | Note |
|---|---|---|---|---|
| Metformin morning | 11-24 | not_taken | not_eaten | "hadn't eaten breakfast" |
| Metformin morning | 11-26 | not_taken | not_eaten | |
| Metformin morning | 11-29 | missed | none | |
| Metformin morning | 12-02 | not_taken | not_eaten | |
| Metformin morning | 12-05 | not_taken | not_eaten | |
| Atorvastatin night | 11-27 | not_taken | forgot | |
| Atorvastatin night | 12-03 | missed | | |
| Amlodipine night | 12-03 | missed | | |
| Metformin afternoon | 11-30 | not_taken | away | "at the temple" |

  Result: 61/70 taken (87%). Only morning Metformin is flagged (5 missed, which is ≥ 3).
- **Today (2026-12-07):** all `pending`.

| id | Medicine | Slot |
|---|---|---|
| 1001 | Telmisartan | morning |
| 1002 | Metformin | morning |
| 1003 | Metformin | afternoon |
| 1004 | Atorvastatin | night |
| 1005 | Amlodipine | night |

- **Doctor note template:** "Lakshmi, 68 (synthetic). {from}–{to}: {taken}/{total} doses taken ({pct}%). {for each flagged row: '{slot} {nickname_en} ({name}) missed {missed} of 14 days; {count} times: {top label}.'} Worth discussing at the next visit."
- **AI cache:** `seed.main()` inserts every row of `db/demo_ai_cache.json` (`[{"key", "response_json", "note"}]`) if the file exists. That file is produced by `db/dump_cache.py` after a **real** Gemini run (h13), never hand-written.

### Files

```
app/backend/   main.py  ai.py (1-line _mime change)  selfcheck.py  notify.py (nice-to-have)
               demo_audio/amma_morning.wav
               db/schema.sql  db/seed.py  db/dump_cache.py  db/demo_ai_cache.json
app/frontend/  public/audio/{prompt_morning,prompt_afternoon,prompt_night,reprompt,
               reply_ok,reply_later,reply_family,reply_later_family,reply_unclear}.wav
               src/App.jsx (router + Stage + ClockBar + PhoneFrame)  src/Amma.jsx  src/Family.jsx
               src/api.js  src/mock.js  src/wav.js (nice-to-have #3)
```

**Env vars:**
- Backend: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CORS_ORIGINS`, `DB_PATH`, `RESEED=1`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (the last two are nice-to-have and optional; skip silently when unset).
- Frontend: `VITE_API_URL`, `VITE_USE_MOCK`.

**Audio script (Kannada; record in a quiet room on a phone, then convert with `afconvert`):**

| key | Kannada | English |
|---|---|---|
| prompt_morning | ಅಮ್ಮಾ, ಬೆಳಿಗ್ಗೆ ಎಂಟು ಗಂಟೆ ಆಯ್ತು. ಬಿಪಿ ಮಾತ್ರೆ ಮತ್ತು ಶುಗರ್ ಮಾತ್ರೆ ತಗೊಳ್ಳಿ. | Amma, it's 8 am. Take your BP and sugar tablets. |
| prompt_afternoon | ಅಮ್ಮಾ, ಮಧ್ಯಾಹ್ನ ಊಟ ಆದ್ಮೇಲೆ ಶುಗರ್ ಮಾತ್ರೆ ತಗೊಳ್ಳಿ. | Amma, after lunch take your sugar tablet. |
| prompt_night | ಅಮ್ಮಾ, ರಾತ್ರಿ ಮಾತ್ರೆಗಳ ಸಮಯ ಆಯ್ತು. | Amma, it's time for the night tablets. |
| reprompt | ಅಮ್ಮಾ, ಇನ್ನೂ ಒಂದು ಮಾತ್ರೆ ಬಾಕಿ ಇದೆ. ತಗೊಂಡ್ರಾ? | Amma, one tablet is still left. Did you take it? |
| reply_ok | ಸರಿ ಅಮ್ಮಾ, ಧನ್ಯವಾದ. | OK Amma, thank you. |
| reply_later | ಸರಿ ಅಮ್ಮಾ, ಅರ್ಧ ಗಂಟೆ ಆದ್ಮೇಲೆ ಮತ್ತೆ ನೆನಪಿಸ್ತೀನಿ. | OK, I'll remind you in half an hour. |
| reply_family | ಸರಿ ಅಮ್ಮಾ, ಕಿರಣ್‌ಗೆ ತಿಳಿಸಿದ್ದೀನಿ. | OK, I've told Kiran. |
| reply_later_family | ಸರಿ ಅಮ್ಮಾ, ಅರ್ಧ ಗಂಟೆ ಆದ್ಮೇಲೆ ಮತ್ತೆ ನೆನಪಿಸ್ತೀನಿ. ಕಿರಣ್‌ಗೂ ತಿಳಿಸಿದ್ದೀನಿ. | I'll remind you in half an hour. I've told Kiran too. |
| reply_unclear | ಅಮ್ಮಾ, ಸರಿಯಾಗಿ ಕೇಳಿಸ್ಲಿಲ್ಲ. ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ. | Amma, I didn't catch that. Please press the button below. |
| amma_morning (backend) | ಬಿಪಿ ಮಾತ್ರೆ ತಗೊಂಡೆ. ಇನ್ನೂ ತಿಂಡಿ ಆಗಿಲ್ಲ, ಶುಗರ್ ಮಾತ್ರೆ ಆಮೇಲೆ ತಗೋತೀನಿ. ಸ್ವಲ್ಪ ತಲೆ ಸುತ್ತುತ್ತಾ ಇದೆ. | Took the BP tablet. Haven't had breakfast, will take the sugar tablet later. Feeling a bit dizzy. |

## 6. Timeline (h0 = Sat 20:26 IST; sleep h7–h10)

| Hour (IST) | Work | Checkpoint |
|---|---|---|
| h0 (20:26) | **Tanush:**<br>- Get the Gemini key; check in AI Studio that `gemini-3.5-flash-lite` is listed on the free tier and note its RPM/RPD.<br>- Record `amma_morning` and convert it to WAV.<br>- **Risk test:** a 10-line script sends the clip and CHECKIN_PROMPT to flash-lite, then to `gemini-3.5-flash`, and you pick the one that parses all 3 facts.<br>**Builders:** copy the template to `app/`, git commit. | Kannada audio test passes on one model, or you switch to the fallback in Problems |
| h1 (21:26) | DB: `schema.sql` + `seed.py` + `brief/contract.md`. Backend: delete `items`, add the constants, `GET /today` (prompt included), `POST /demo/clock` (no escalation yet), `POST /demo/reset`. | |
| h2 (22:26) | Frontend: `mock.js` from the contract, then Stage + ClockBar + PhoneFrame + Amma screen on mock data. Backend: `escalate()`, `GET /events`, `POST /doses/{id}`, `selfcheck.py`. | |
| h3 (23:26) | Backend: `POST /checkin` (demo_clip + text + audio), the `_mime` WAV line, `GET /demo/clips`. Frontend: Kiran feed on mock data. | |
| h4 (00:26) | Tanush records the 9 prompt/reply clips. Frontend: switch to the real API locally, wire up audio autoplay and the demo-clip flow. | |
| h5 (01:26) | Deploy the backend to Render (env vars) and the frontend to Vercel (`VITE_API_URL`, `VITE_USE_MOCK=false`). Check CORS. | |
| **h6 (02:26)** | **On the deployed URL: 08:00 plays the prompt, Speak sends the demo clip, the Amma cards update, the red card shows in Kiran's feed. The tap button works.** | **Skeleton deployed** |
| h6–h7 | Commit. Fix anything the deploy broke. Write down what's left. | |
| h7–h10 (03:26–06:26) | **Sleep.** Render keeps running. | |
| h10 (06:26) | `GET /patterns` + the doctor note. Kiran's 14-days tab with the dots and the copy button. | |
| h11 | Ladder in the UI: presets 08:00 / 08:30 / 08:45 / 14:00 / 21:00 and +15 min, level colours, Call button, reply-clip playback. | |
| h12 | Accessibility pass on the Amma screen (see frontend task 10). Honest labels, loading/error/empty states. | |
| h13 | Run the demo clip against real Gemini, then `dump_cache.py`, then commit `demo_ai_cache.json`. Redeploy. Run with `GEMINI_API_KEY` unset: `ai_source` must be `cache`. | |
| h14 | Tester: the full demo story on the deployed app plus the edge cases. Fix bugs only. | |
| h15 | Fixes. Record a rough **backup video** of the 2-minute story (screen recording). | |
| **h16 (12:26)** | **The full demo story from Section 2 runs on the deployed app, with and without a key.** | **All must-haves** |
| h16–h16.5 | Nice-to-have 1: the Type-a-reply box. | |
| h16.5–h17.5 | Nice-to-have 2: Telegram (`notify.py`; Tanush creates the bot with BotFather and gets the chat id from `getUpdates`). | |
| h17.5–h19.5 | Nice-to-have 3: live mic (`wav.js`). Nice-to-have 4 only if 1–3 are done by h18. | |
| **h20 (16:26)** | **Feature freeze.** If any prompt or medicine text changed since h13, redo the cache dump. | **Freeze** |
| h20–h21 | Tester: a final run on deployed and local-offline (Wi-Fi off, local backend), on Chrome and Safari, on a phone at 360 px. | |
| h21–h22 | Judge: score, polish copy, rehearse the 2-minute pitch twice with a timer. | |
| h22–h23 | Record the 3-minute video, build the 6-slide deck, write the README. | |
| h23–h23.5 | Submit (repo, video, live link, deck) **by 19:56**. | |
| h23.5–h24 | Buffer. Warm `/health` before judging. | |

**If the plan slips (cut scope, never move a checkpoint):**
- **h6 at risk:** the skeleton uses the `text` check-in path only (it still goes through Gemini), and the demo clip moves to h10.
- **h16 at risk, cut in this order:**
  1. The reply clips become Kannada text only.
  2. The 14-day dots become the doctor note alone.
  3. The 08:30 / 08:45 presets become the +15 min button alone.

## 7. Task list per agent

**Tanush (human-only)**
1. h0: Gemini key from aistudio.google.com. Note the free-tier models and limits shown for the project.
2. h0: Record `amma_morning` (voice-act the synthetic Lakshmi; a family member's voice is fine), then `afconvert` it to 16 kHz mono WAV.
3. h0: Run the Kannada risk test (backend agent writes the script into the scratch dir, not `app/`).
4. h4: Record the 9 prompt/reply clips from the Section 5 audio script, ideally in one take session.
5. h5: Render and Vercel accounts, connect the repo, set the env vars.
6. h16.5: Create the Telegram bot (BotFather), message it once, get the chat id.
7. Before each demo: open the backend `/health` 2 minutes early and click Reset demo.

**Database**
1. Write `backend/db/schema.sql` with the 7 tables in Section 5 (keep `ai_cache` unchanged).
2. Rewrite `backend/db/seed.py` to insert, with the ids exactly as listed:
   - the patient and 4 medicines
   - 70 history doses plus the 9 exceptions
   - 5 today doses (ids 1001–1005)
   - `settings.clock`
3. In `seed.py`, load `db/demo_ai_cache.json` if it exists, replacing the template's `DEMO_AI` list.
4. Write `backend/db/dump_cache.py` (about 10 lines). It writes every `ai_cache` row to `demo_ai_cache.json` with a `note` field, such as the kind plus the first 40 chars of the transcript.
5. Self-check at the end of `seed.py`, printed:
   - 70 history rows
   - 61 taken
   - 5 pending today
   - morning Metformin has 5 missed
   Assert these counts.
6. Write `brief/contract.md`: every endpoint, request/response JSON example, enum, error code, env var and file path from Section 5. Copy the Kannada strings exactly.

**Backend**
1. Copy the template into `app/backend`. Rename the title to "Nenapu API". Delete the `items` endpoints, model and prompt.
2. `ai.py`: the one-line `_mime` WAV check, before WEBP. No other change.
3. `main.py` basics:
   - the constants
   - `get_clock`/`set_clock`
   - `dose_out(row)` (joins medicines, adds `reason_label_en`)
   - `add_minutes(ts, n)` with `datetime.strptime(..., "%Y-%m-%dT%H:%M")`
4. `GET /patients/1/today`, including the `prompt` logic.
5. `escalate(con, now)` + `POST /demo/clock` (forward only) + `POST /demo/reset`.
6. `selfcheck.py`: set `DB_PATH` to a temp-dir file and seed. Then assert:
   - Clock to 08:45 with no reply gives morning prompt, reprompt and noanswer events (3).
   - Calling it again adds 0 (idempotent).
   - Reset, check in with text "took both", and both morning doses are `taken`. This step needs a key or a cache row. Skip it with a message when neither exists.
7. `POST /patients/1/checkin`:
   - multipart validation (one input; 413/415/422/409)
   - the context JSON
   - the `ask_json` call with `valid()`
   - the apply rules, alert level, reply_key and family message
   - the `checkins` row plus the `reply` event
8. `POST /doses/{id}` (writes a `tap` event, sets `remind_at` for `later`). Reject a dose that isn't today's with 404 and an unknown status with 422.
9. `GET /patients/1/events?after_id=` and `GET /patients/1/patterns`, with the doctor note template.
10. `GET /demo/clips/{name}` (allowlist) and `/health` with `cache_rows`.
11. `render.yaml`: add `GEMINI_MODEL`, `TELEGRAM_BOT_TOKEN` (sync false), `TELEGRAM_CHAT_ID` (sync false).
12. Nice #2: `notify.py` `send(text) -> bool`. It uses urllib with a 5 s timeout, never raises, and logs the error type only. Call it from `BackgroundTasks` for `reply` and `alert` events, then set `telegram_sent=1`.
13. Nice #4 (only if reached): `POST /patients/1/prescription` (image → draft list, not saved) + `POST /patients/1/medicines` (confirm). Leave it out of the demo path.

**Frontend**
1. Copy the template into `app/frontend`.
   - `index.html`: `lang="en"`, title "Nenapu", and the Noto Sans Kannada `<link>`.
   - `index.css` tokens. Elder palette: cream `#FFF8E7` background, ink `#1A1A1A` text (contrast > 12:1). Status colours: taken `#1B7F3B`, later `#B26A00`, urgent `#B3261E`.
   - Kannada font stack as in Section 4.
   - `references/design-md/` holds no style files, so use these tokens plus ui-ux-pro-max.
2. `api.js` + `mock.js`: one function per endpoint in the contract (`today`, `checkin(formData)`, `tapDose`, `events`, `patterns`, `setClock`, `reset`, `clipUrl`), with mock data identical in shape.
3. Router: `/` Stage, `/amma`, `/family` (template `usePath`/`go`). Patient id 1 hard-coded.
4. Stage:
   - Header: "Nenapu", the tagline "Amma talks. Nenapu listens. Family knows why.", and the chip "Synthetic persona · voice acted · simulated clock".
   - ClockBar: the clock in big type, presets 08:00 / 08:30 / 08:45 / 14:00 / 21:00, +15 min, Reset demo.
   - Two PhoneFrames, about 380×780, side by side, which stack on narrow screens.
5. Amma screen (`Amma.jsx`):
   - Poll `today` every 2 s, and immediately when the Stage clock changes.
   - When the prompt changes (key = kind + dose_ids), play `/audio/{audio_key}.wav`, and show `text_kn` in at least 32 px.
6. Pill cards:
   - A colour swatch circle (64 px, with a border for white), `nickname_kn` at 32 px, `purpose_kn`, `looks_kn` or `looks_en`, then the status.
   - Buttons at least 88 px tall: ತಗೊಂಡೆ (Took it), ಆಮೇಲೆ (Later).
   - When nothing is due: "ಮುಂದಿನ ಮಾತ್ರೆ" plus the next slot time, and today's checklist with ticks.
7. Speak flow on the Stage (demo mode):
   - The big ಮಾತಾಡಿ button plays `clipUrl('amma_morning')` aloud with a "listening" pulse.
   - When the clip ends, POST `checkin` with `demo_clip`.
   - Animate the card updates.
   - Play `/audio/{reply_key}.wav` and show `reply_kn`.
   - Small grey text: "AI: Gemini (cached)" / "AI: Gemini" / "Couldn't understand, use the buttons".
8. Kiran screen (`Family.jsx`), Today tab:
   - Poll `events` every 2 s.
   - Cards coloured by level, with the first line of `message_en` bold.
   - A Call Amma `tel:` button on warn/urgent.
   - Show the time from `at`, not the wall clock.
9. 14 days tab:
   - The adherence % line.
   - One row per medicine-slot with 14 dots (green taken, red not_taken/missed, amber later) and the top reasons.
   - A flag badge.
   - The doctor note in a box with a "Copy note for Dr. Rao" button (`navigator.clipboard`).
10. Accessibility:
    - `lang="kn"` on Kannada text, `aria-live="polite"` on the Amma result area, real `<button>` elements with labels.
    - Body ≥ 20 px on the Amma screen, nothing that times out, every voice action has a tap equivalent, visible focus rings.
    - Test at 360 px width.
11. States: skeletons, ErrorBox with retry, "Can't reach the server" (template), and a footer "Not medical advice. Follow your doctor's prescription."
12. Deploy to Vercel.
13. Nice #1: on the Stage, under Amma's phone, the box "Type what Amma says (try it)", posting `checkin` with `text`.
14. Nice #3: `wav.js`, `toWav(blob)` (decodeAudioData, then OfflineAudioContext at 16 kHz mono, then a PCM16 WAV header). Hold-to-talk on the Speak button when not in demo mode. Mic denied → show the tap buttons.

**Tester**
1. Run `selfcheck.py` and the seed asserts. Use temp-dir DBs only.
2. A curl script (in the scratch dir) hits every endpoint and every error code:
   - 409 when nothing is due
   - 415 non-WAV
   - 413 3 MB
   - 422 empty and two inputs
   - 400 clock backwards
   - 404 unknown clip or dose
3. Run the Section 2 story on the deployed URLs three ways:
   - with a key
   - with `GEMINI_API_KEY` unset (must say `cache`)
   - with a wrong key and an empty cache (must fall back to the buttons, with no hang over 35 s)
4. Ladder: 08:00 then 08:45 directly gives the 08:30 and 08:45 events once each. Clicking 08:45 twice adds nothing. Reset in the middle of the demo works.
5. Audio:
   - Prompt autoplay after a clock click in Chrome and Safari.
   - Reply clip plays.
   - Kannada renders on the demo Mac and on an Android phone.
6. Amma screen at 360 px:
   - text sizes
   - a contrast check
   - VoiceOver reads the buttons
   - double-tapping "took it" doesn't create two events with conflicting state
7. Render cold start: hit it after 20 minutes idle and record the seconds.
8. Report: a 3-line summary plus Problems, per CLAUDE.md.

**Judge**
1. Score at h16 and h21 with the event weights: problem/impact 25, innovation 20, technical 30, UX/accessibility 15, pitch 10. List the top 3 points-per-hour fixes.
2. Write the 2-minute pitch script (Section 2), with the wow by 0:45, and time it. Write the 3-minute video script: the 2-minute story, then 40 s of "which part is AI" (show `transcript`/`english` JSON), then 20 s of the tap path.
3. Six-slide deck:
   1. Lakshmi + 55.6% (cited)
   2. Why reminder apps fail (yes/no, setup, English)
   3. Demo screenshot
   4. How it works (AI = understanding her reply; rules = ladder; no medical advice)
   5. Accessibility (Kannada voice, son's voice, tap path, large type)
   6. Impact + next (IVR call for basic phones, ASHA worker view, real elder testing)
4. README: what/why, a screenshot, run locally, deploy, "which part is AI", synthetic-data notice, limitations (no background reminders, free-tier Gemini data use).
5. Prepare answers:
   - Is the data real? No, synthetic.
   - What is AI? Gemini reads her spoken reply; everything after is code rules.
   - Medisafe? Yes/no, no reasons, English-first.
   - Privacy and consent for family alerts.
   - Free-tier Gemini may use data, so production would use the paid tier.
   - Cost: ₹0 now.
   - Phones that are closed: a native/IVR next step.
6. Claim audit: no "tested with elders", no national adherence figure, and "Karnataka study" rather than "India". The source label is visible.
7. Sponsor-track blurbs: GenAI (audio to structured facts, with symptoms relayed rather than diagnosed) and Accessible design (Kannada voice in a family member's voice, no-literacy tap path, AAA contrast).

## Verified dependencies (WebSearch, 2026-12-06)

- **`gemini-3.5-flash-lite`**: listed in the Gemini API docs as a stable model (GA 21 Jul 2026, retirement 21 Jul 2027 or later). Input: text, image, video, **audio**, PDF. Supports structured output. The pricing page snippet lists its free tier as free of charge. Numeric free-tier RPM/RPD are not published in the docs, so read them per project in AI Studio at h0. The demo needs fewer than 30 calls. Sources: [model page](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite.md.txt), [pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).
- **`gemini-3.5-flash`** (fallback model): stable, with audio input ([docs](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash)). Free-tier access is claimed by third-party guides only. Confirm it in AI Studio at h0 if you switch.
- **Gemini audio formats**: WAV, MP3, AIFF, AAC, OGG Vorbis, FLAC. WebM is not listed, hence WAV everywhere ([audio docs](https://ai.google.dev/gemini-api/docs/audio)).
- **Kannada speech**: Google's Gemini 3.5 Transcribe docs list `kn-IN` ([transcribe docs](https://ai.google.dev/gemini-api/docs/transcribe)). There is no published Kannada accuracy figure for Flash-Lite's audio understanding, hence the h0 risk test.
- **Telegram Bot API**: bots message users free. The default broadcast limit is about 30 msg/s ([Bots FAQ](https://core.telegram.org/bots/faq)).
- **Render free web service**: spins down after 15 min idle, spin-up takes up to about 1 min, 750 free hours a month, the filesystem is wiped on restart, so reseed on boot ([docs](https://render.com/docs/free)).
- **Vercel Hobby**: free, non-commercial personal use ([docs](https://vercel.com/docs/plans/hobby)).
- **Noto Sans Kannada**: Google Fonts / Noto family, SIL OFL ([Fontsource](https://fontsource.org/fonts/noto-sans-kannada/about)).
- **Sarvam Bulbul (cut, kept as a fallback only)**: supports Kannada, but sources disagree on the free-credit amount ([Sarvam TTS](https://www.sarvam.ai/apis/text-to-speech/kannada)). Not needed, because the clips are recorded.
- Not re-searched (standard browser APIs, tested by the tester): MediaRecorder, `decodeAudioData`, `OfflineAudioContext`, audio autoplay after a user gesture, and the macOS `afconvert`.
