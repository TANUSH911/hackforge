# IronPlate: demo script

There are two versions:
- **Live pitch, 2:00.** Use this on stage.
- **Video, 3:00.** The event requires it. It adds "How we counted", the fix-it path and the Kannada flip.

Every number below comes from `brief/contract.md` and was re-checked against the running app with no API key.

## Before you start (T-10 min)

1. **Start the backend and the frontend** (commands are in `app/README.md`), or use the deployed URL. Open `<API>/health` and check it shows `"ok": true`. On Render, open it 2 minutes early because the free server sleeps.
2. **Set up Chrome.**
   - Full screen, zoom 100%, bookmarks bar hidden, notifications off.
   - The screen must be at least 1024 px wide so the side panel shows next to the phone frame.
3. **Reset and pick the language.**
   - In the app footer, click **Reset demo**. Home should say "5 of your last 6 meals were low in iron".
   - Click **English** (top right) so English is the big line. Leave Kannada for the planned flip.
4. **Open these tabs, in order:**
   - (1) the app, on Home
   - (2) the backup app in mock mode (see Backup plan)
   - (3) the backup video file
   - (4) the deck
5. **Single taps only.** A double-click on a sheet's button can hit whatever is underneath it.

## Live pitch (2:00)

About 250 spoken words. If you run long, cut the lines marked *(cut)*, never the wow.

| Time | Do (exact clicks) | Say (exact words) |
|---|---|---|
| 0:00–0:12 | Home is on screen: the 57% card and Savitha's card. Don't touch anything. | "Meet Savitha. She's a made-up persona, but a real pattern: 32, a tailor in Peenya, tired every day, and she thinks that's normal. Fifty-seven percent of Indian women her age are anaemic." |
| 0:12–0:20 | Scroll down to **Or try a demo photo**. | "This is IronPlate. She snaps her lunch, sees its iron, and gets cheap swaps from her own kitchen." |
| 0:20 | Click the **Lunch: rice meal** photo card, once. "Reading your plate…" shows for about 1 second. | *(pause while it scans)* |
| 0:22–0:33 | On the meal screen, point at the chips, then at the dark label at the top right of the photo ("Saved demo answer"). | "AI only names the dishes, from a fixed list of local dishes: rice, sambar, rasam, half a dal. What it can't count, it lists. This is a saved demo answer, and the screen says so." |
| 0:33–0:37 | Scroll a little to the iron card: **≈2.9 mg · Low · 30%**. | "About 2.9 milligrams of the 10 this meal should give. Low." |
| 0:37–0:41 | On **Tea or coffee with this meal?**, click **Yes** once. | "Chai with lunch? Yes. Tea blocks iron, so that tip goes to the top." |
| 0:41–0:50 | **WOW.** Under **Cheap swaps**, click **Swap rice for ragi mudde** (+5.0), then **Add a handful of roasted chana (hurigadale)** (+1.8). The bar turns red → green: **≈9.7 mg · Good**, "Was ≈2.9 → +6.8 mg from 2 swaps". | "Swap rice for ragi mudde: about the same cost. Add a handful of roasted chana: a few rupees. Red to green. 9.7 milligrams. Good. No calorie counting." |
| 0:50–1:00 | Scroll down and click **See your week**. | "Her week: 6 of her last 7 meals were low in iron. That's demo data, and it's labelled." |
| 1:00–1:08 | Under **Three quick questions**, click **Tired most days?** (it turns to Yes), then **Breathless on stairs?** (Yes). Leave **Heavy periods?** on No. Click **Check**. | "Three taps. Tired. Breathless on stairs." |
| 1:08–1:15 | The card **Get a haemoglobin (Hb) test soon** appears. Point at the body text. | "It never says 'you're anaemic'. Only a blood test can tell that. And Hb tests are free at government health centres." |
| 1:15–1:22 | Click **Show this to the nurse**. A full-screen card opens in English and Kannada. | "So she gets a card to hand the nurse, in Kannada and English." |
| 1:22–1:40 | Click the **X** (top right) to close. Point at the left panel ("1 · AI names the dishes…"). | "How it works: Gemini vision names the food, only from our dish list, and she can tap any dish to fix it. The iron numbers come from IFCT 2017, India's national food tables, with codes and page numbers. Swaps and the test nudge are plain rules. No diagnosis." |
| 1:40–2:00 | Stay on the Hb card, or switch to deck slide 6. | "Savitha didn't count a calorie. She swapped rice for ragi, added a few rupees of chana, moved her chai, and asked for a free Hb test. *(cut: Next, we want to try it with women at a garment-unit health desk.)* IronPlate: cheap swaps, honest nudges." |

**Check the screen against these numbers.** If something doesn't match, follow the rescue line.

| Screen | Must show | If not |
|---|---|---|
| Meal chips | Rice ×1½ · Sambar · Rasam · Dal ×½. "Not counted: beans palya, papad, cucumber raita, chutney powder, green chutney" | Wrong meal. Click Back, then Reset demo, and start over (about 10 s). |
| Iron card | ≈2.9 mg · 30% · Low | Same as above. |
| After 2 swaps | ≈9.7 mg · 100% · Good | Ragi got toggled off. Tap it once more. Or type `/meal/7?s=1,6` in the address bar. |
| After a real Gemini dump, if Rice came back as ×1 | ≈7.9 mg · Fair after 2 swaps | Also tap **Swap rasam for huruli saaru** (+2.2). That gives ≈10.1 mg · Good. |
| Week | "6 of your last 7 meals were low in iron" | Fine as long as it's 6 of 7. |

**Jump URLs** (every screen survives a refresh):
- `/meal/7?s=1,6`: the wow
- `/week?a=110`: the Hb result
- `/week?a=110&nurse=1`: the nurse card

Meal 7 exists only after the demo-photo tap that follows a reset.

## Backup plan (switch without a long apology: "Let me show you the recording.")

1. **A screen shows "Can't reach the server".**
   - Click **Try again** once.
   - If it fails again, go to step 2.
2. **Mock-mode tab (no backend at all).**
   - Start it beforehand from `app/frontend`: `VITE_USE_MOCK=true node node_modules/vite/bin/vite.js --port 5192` (pick any free port).
   - It runs the same demo with the same numbers from bundled demo data.
   - A chip says "Mock mode: no server, demo data". Say: "This is the offline mode, same numbers."
   - Set English on that tab too: the language is saved per port.
3. **Recorded video.** Record the 2:00 version at about hour 20, while everything works, and keep it in tab 3. Play it full screen and talk over it, or let it play.
4. **Screenshots** (`pitch/screenshots/`), the last resort. Walk through them in order:
   - `1-home-laptop.png`
   - `2-meal-before.png`
   - `3-wow-swaps.png`
   - `5-hb-check.png`
   - `4-nurse-card.png`
5. **No Wi-Fi.** The local backend and frontend need no internet, and the demo needs no API key. Only the Google font is lost: the Mac falls back to Kannada Sangam MN, which still renders.

## Video version (3:00, required by the event)

Record at 1920×1080 with browser zoom 125% (QuickTime or OBS). Start on the hook, not on a title card. End on the product name and the URL.

| Time | Do | Say |
|---|---|---|
| 0:00–0:50 | Same as the live pitch, 0:00–0:50, up to the wow. | Same words. |
| 0:50–1:20 | Scroll down and click **How we counted**. Show the rows: dish, grams, IFCT code and page. Show the "Saved demo answer, confidence 90%" line and the note on roasted chana (B001). Close the sheet. | "Is it real? Every number traces back to a food code and a page in IFCT 2017. For roasted chana, IFCT has no roasted value, so we use raw Bengal gram dal, and we say so." |
| 1:20–1:35 | Scroll up to **On your plate**. Click **+ Add dish** to show the dish picker grouped by kind, then close it without picking. | "If the AI gets it wrong, or there's no AI at all, she picks her dishes by hand. Nothing is invented." |
| 1:35–1:45 | Click **ಕನ್ನಡ** at the top right. The whole screen flips. Click **English** again. | "One tap, and the whole app is Kannada-first." |
| 1:45–2:15 | Click **See your week**, then follow the live script from 0:50 to 1:22 (the week, 3 taps, the Hb card, the nurse card, close). | Same words. |
| 2:15–2:35 | Show deck slide 4 (How it works). | The "How it works" line from the live pitch, then: "The demo answers are saved, hand-written placeholders, labelled 'Saved demo answer'. With a key, a live upload calls Gemini and says so." `[AFTER DUMP: "The saved answers are what Gemini returned for these photos."]` |
| 2:35–3:00 | Show deck slide 6, then end on the app's Home screen with the URL as a caption. | The impact line, then: "Next: a pilot at a garment-unit health desk, measuring how many women actually get tested. IronPlate: cheap swaps, honest nudges." |

`[AFTER DUMP]` If a real key works, you can add a 15 s beat after 1:35. Upload one real photo of your own lunch. The label at the top right should read **AI: Gemini**. Only show this if it worked on camera. Never fake it.
