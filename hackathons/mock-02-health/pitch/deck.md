# IronPlate: deck (6 slides, as the event requires)

Rules: at most 25 words on a slide. Speaker notes go under each slide. Screenshots are in `pitch/screenshots/`, taken from the running app with real seed numbers. Lines marked `[AFTER DUMP]` change only once `db/dump_cache.py` has run with a real Gemini key. Until then, use the "now" wording.

---

## Slide 1: Problem

> # 57%
> of Indian women aged 15–49 are anaemic.
>
> Savitha calls it "just tired."
>
> <sub>NFHS-5 (2019–21), Lok Sabha reply AU5023 · Savitha is a synthetic persona</sub>

**Speaker notes**
- "Meet Savitha. She's a made-up persona, but a real pattern. She's 32, a tailor at a garment unit in Peenya, and tired every day. She thinks that's normal."
- "57% of Indian women her age are anaemic, per NFHS-5."
- Optional, only if asked: it was 53.1% in NFHS-4, so the figure went up ([PIB, Aug 2022](https://pib.gov.in/PressReleasePage.aspx?PRID=1847435)).
- Don't say "most never get tested". We have no source for it.

---

## Slide 2: Solution

> # IronPlate
> Snap an everyday meal. See its iron. Get cheap local swaps, and a nudge to a free Hb test.
>
> `[screenshot: screenshots/3-wow-swaps.png]`

**Speaker notes**
- One sentence, then go straight to the app: "IronPlate never counts a calorie. It finds the cheapest iron already in a Karnataka kitchen."
- The screenshot shows the wow state: a rice lunch at ≈2.9 mg Low, then two swaps bring it to ≈9.7 mg Good.
- "Free" only in its sourced form: Hb tests are free at government health centres.

---

## Slide 3: Demo

> # Live: Savitha's lunch
> ≈2.9 mg · Low
> \+ ragi mudde, + roasted chana
> ≈9.7 mg · Good
> Then: Hb nudge → nurse card

**Speaker notes**
- Switch to the app now. Follow `demo-script.md` exactly.
- Expected numbers:
  - lunch ≈2.9 mg, 30%, Low
  - swaps +5.0 / +2.2 / +1.8
  - ragi + chana: ≈9.7 mg, 100%, Good
  - week: "6 of your last 7 meals were low in iron"
- If the live demo fails, play the backup video without apologising.

---

## Slide 4: How it works

> ```
> Photo → Gemini names dishes → She confirms → IFCT 2017 maths → Swaps + Hb nudge (rules)
> ```
> AI only names food. No diagnosis.
>
> React · FastAPI · SQLite · Gemini

**Speaker notes**
- "AI only names the dishes, chosen from our fixed list of 19 local dishes. It can't invent a dish or a number. She can tap any chip to fix it."
- "The iron numbers come from IFCT 2017, India's national food tables, with food code and page. The target is ICMR-NIN's 29 mg a day for adult women, split over 3 meals, so about 10 mg."
- "Swaps, the tea tip and the Hb nudge are plain rules."
- Honest line, now: "The demo answers are saved, hand-written placeholders, and the screen says 'Saved demo answer'. With a key, a live upload calls Gemini and says so."
- `[AFTER DUMP]` Replace that with: "The saved answers are what Gemini returned for these photos."
- If there's no answer, nothing is invented. She just picks her dishes.

---

## Slide 5: Built for Savitha (Accessible design track)

> # Built for Savitha
> Kannada first, English underneath
> Big type, 56 px main buttons
> Colour plus words, never colour alone
> Bilingual card for the nurse

**Speaker notes**
- "One tap flips the whole app between Kannada and English."
- "Low, Fair and Good always have a word, not just a colour. The bar value is read out to screen readers."
- "The nurse card is full screen and bilingual. She shows it at the counter instead of explaining."
- The demo runs with no API key and no Wi-Fi.
- Don't claim user testing. If fix 5 happened, say exactly that: "we showed it to 2 people".
- Not done yet: voice for low-literacy users, and a native-speaker review of the Kannada.

---

## Slide 6: Impact & next

> # Success = she gets an Hb test.
> Next:
> 1. Pilot at a garment-unit health desk
> 2. Kannada voice for low literacy
> 3. Real-photo accuracy check
>
> IronPlate · [GitHub link]

**Speaker notes**
- "Savitha didn't count a calorie. She swapped rice for ragi, added a few rupees of chana, moved her chai, and asked for a free Hb test."
- "The number we'd move is how many women go for the test within 2 weeks. We haven't measured it yet. That's what the pilot is for."
- Accuracy check: run 20+ real home lunch photos through Gemini, compare against what was actually on the plate, and have a nutritionist review the recipe grams.
- A product would also need NIN's written permission to use the IFCT data (see `app/backend/db/demo/CREDITS.md`).
- End on the name: "IronPlate: cheap swaps, honest nudges."
