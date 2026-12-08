# Judge report: IronPlate (mock-02-health)

Judged on what runs, not on the plan. I ran the backend (no `GEMINI_API_KEY`, temp DB) and the frontend on spare ports, walked the demo, took screenshots (`pitch/screenshots/`), then stopped both servers. Every number matched `brief/contract.md`: lunch ≈2.9 mg · 30% · Low; swaps +5.0 / +2.2 / +1.8; ragi plus chana gives ≈9.7 mg · Good; week "5 of 6", then "6 of 7"; Hb result `strongly_suggest` plus the nurse card.

**Source note:** `brief/research.md` covers Problem 1 (medication adherence), which was dropped. Nothing in it supports IronPlate. The 57% figure comes from the "Verified dependencies" section of `plan.md`. I re-checked it: NFHS-5 (2019–21) gives 57.0% of women aged 15–49 as anaemic, in several Lok Sabha replies and PIB releases. It was 53.1% in NFHS-4.

## 1. Score

| Criterion (weight) | Score | Evidence |
|---|---|---|
| Problem understanding & impact (25%) | **7** | There is a named persona (Savitha, tailor, Peenya, labelled synthetic), one cited number on screen, and a concrete end point (a free Hb test at a government centre). But nobody has tested it, and "meal swaps lead to better Hb" is asserted, not shown. |
| Innovation (20%) | **7** | "Food photo to nutrition" is a common idea. Three things lift it: tracking iron only, cheap Karnataka swaps, and a bilingual card she hands the nurse that never says "anaemic". |
| Technical execution (30%) | **6** | The full stack is solid. 11 endpoints pass 69 of 70 contract checks, and it handles refresh, backend-down, bad files and huge photos. But the hard part, Gemini vision, has never run: all 3 demo answers are hand-written placeholders, and nothing is deployed. |
| UX & accessibility (15%) | **8** | Kannada comes first with English under it. Text is large, the main buttons are ≥56 px, levels use colour plus words, an aria-live region announces the bar, the 360 px layout was checked, reduced motion is respected, and a sticky bar stays visible while you tap swaps. Missing: native-speaker review, voice for low-literacy users, and a real-device test. |
| Pitch (10%) | **6** | The story in the plan is strong. But no video has been recorded, though the rules require one; there has been no rehearsal; and before this step `app/README.md` was still the template. |

**Weighted total: 6.75 / 10 (67.5 / 100).**
(7×.25 + 7×.20 + 6×.30 + 8×.15 + 6×.10 = 1.75 + 1.40 + 1.80 + 1.20 + 0.60)

**Predicted rank: about 8th of 50 (likely range 5th–12th).** The polish and honesty put it in the top fifth. A placeholder AI and no live link keep it out of the top 3. It is a real contender for the **Most accessible design** track. For **Best use of GenAI** it is weak until a real Gemini run exists. Fixes 1–4 below would push it to 7.5+ and put it in top-5 contention.

## 2. First 30 seconds

**What a judge sees now (1440×900, `pitch/screenshots/1-home-laptop.png`):** IronPlate with a one-line pitch and a 3-step "AI vs rules" list on the left. On the right is a phone frame with a big Kannada headline, the honest-data chip, a dark **57%** card and Savitha's card. It looks like a real product, and the 57% card is a good hook.

**What's wrong:**
- **The first screen is all text.** There is no food and no bar. The Snap button and the demo photos are below the fold.
- **Kannada is the default primary language.** Most judges can't read the biggest text on screen. English is the small grey sub-line.
- **The planned opener is a statistic.** Judges hear anaemia numbers all day. It's not human.

**What would impress (all pitch-only, no code):**
- Before judges arrive, tap **English** so English is primary. Flip to ಕನ್ನಡ once, on purpose, later in the demo ("one tap, the whole app is Kannada-first").
- Open with a person, then the number: *"Meet Savitha. She's a made-up persona, but a real pattern: 32, a tailor in Peenya, tired every day, and she thinks that's normal. 57% of Indian women her age are anaemic."*
- Be on the red **≈2.9 mg · Low** bar by 0:25 and the green **≈9.7 mg · Good** by 0:45.

## 3. Top 5 fixes (ranked by points gained per hour)

| # | Fix | Time | Gain | Type |
|---|---|---|---|---|
| 1 | **Run real Gemini once.** Get a free AI Studio key, then from `app/backend` run `GEMINI_API_KEY=… .venv/bin/python db/dump_cache.py`, then `.venv/bin/python db/seed.py` and `.venv/bin/python selfcheck.py`. Check that `lunch_rice` still gives Rice ×1.5 (if it gives ×1.0, also tap the huruli saaru swap in the demo: ≈10.1 mg Good). Then upload one real lunch photo with the key set and confirm the label reads "AI: Gemini". Finally, swap in the `[AFTER DUMP]` lines in `pitch/`. | 45 min | +3 to 4 (Technical 6→7, Innovation +0.5, unlocks the GenAI track, and gives a true answer to "what part is AI") | No code change. Needs Tanush's key (sign-in). |
| 2 | **Record the 3-minute video** from `pitch/demo-script.md`, plus a 2-minute cut as the live backup. The rules require it, and without it the submission is incomplete. | 1 h | +2 (Pitch 6→8) and no risk of a failed live demo | **Pitch-only** |
| 3 | **Rehearse 3 times with a timer.** English primary, one deliberate Kannada flip, single taps only (the tester found double-click traps), and the wow by 0:45. | 30 min | +1 | **Pitch-only** |
| 4 | **Deploy.** Render from `render.yaml`, then Vercel with root `app/frontend`, `VITE_API_URL` = the Render URL and **`VITE_USE_MOCK=false`**. Open `/health` 2 minutes before judging, and put the URL in `app/README.md` and `pitch/submission.md`. | 1–1.5 h | +1.5 (Technical/completeness; the rules ask for "live link if possible") | Config only. Needs sign-ins. |
| 5 | **Reality check.** Have one native Kannada speaker read every screen, and fix any copy they flag in `i18n.jsx`. Show the app to 2 people for 5 minutes each and write down one honest quote. Say "we showed it to 2 people", never "user-tested". | 1 h | +1 to 1.5 (Problem +0.5, UX +0.5) | Copy edits only |

Not in the top 5: moving the demo tray above the 57% card (the presenter scrolls anyway) and the `wa.me` share link (nice, but nobody scores it).

## 4. Tough questions

**1. "Is this data real?"**
Savitha and her week of meals are synthetic, and that is labelled on every screen. The three meal photos are real Wikimedia photos, credited. The iron values are real IFCT 2017 numbers with food code and page. The grams in each home recipe are our own assumptions, so every number says "≈" and "approximate".

**2. "What part is AI and what's hard-coded?"**
Gemini vision only names dishes from our fixed list of 19 and estimates servings. The iron maths, swaps, tea tip and Hb nudge are plain rules in `main.py`. *Now:* the three demo answers you saw are hand-written placeholders, labelled "Saved demo answer", because we had no API key at build time. A live upload with a key is the only thing labelled "AI: Gemini". *[AFTER DUMP: "The saved answers are what Gemini returned when we ran it; live uploads call Gemini and say so."]*

**3. "Doesn't HealthifyMe / any calorie app already do this?"**
Calorie apps answer "how much did I eat". IronPlate answers "is this plate low in iron, and what cheap swap from a Karnataka kitchen fixes it", Kannada-first. It also ends somewhere a diet app has no reason to go: a free government Hb test, with a card she can show the nurse.

**4. "How does it scale, and what does it cost?"**
The only paid-for step is one Gemini Flash-Lite call per photo, and answers are cached by photo hash. Everything else is SQLite maths that runs in milliseconds. We run on free tiers and haven't measured per-user cost at scale. The real limit is the dish list: each new dish needs an IFCT-cited recipe, which is data entry a nutritionist should review.

**5. "Privacy and misuse?"**
There is no login, no name and no health record. The app stores meal photos and the dish list, and the Hb answers are never saved. Free-tier Gemini may use inputs to improve Google's products, so the demo uses only public food photos and a real launch would use the paid tier. It never diagnoses, never says "you're anaemic", and gives no supplement doses.

**6. "Who pays, and how does it reach Savitha?"**
It's free for her. The first channels we'd test are the health desks at garment units and ASHA workers. We haven't validated a buyer. The next step is a pilot at one unit that measures one thing: how many women actually go for the Hb test.

**Bonus (likely from a doctor on the panel): "Iron on the plate isn't iron absorbed."**
That's right: we count iron eaten, not absorbed, and don't model absorption. That is why the tea and vitamin C tips exist. The app only ever says "may be low" and sends her to a blood test, which is the only thing that can tell.
