# What wins: HealthHack Bengaluru (elderly medication adherence / PHC queues / community health; sponsor tracks GenAI + Accessible design)

## Past winners (confirmed = page states the placing)
| Project | Link | Idea | Why it won |
|---|---|---|---|
| RxGuardian (NVIDIA AI Summit Hackathon NYC, 1st) | https://www.publichealth.columbia.edu/news/columbia-mailman-student-takes-top-honors-nvidia-hackathon | Photo of pill bottle or prescription gives names, dosages and interaction flags | Built in about 1.5 days. Pitch opened with her grandmother's photo ("relatable and human"). The AI was sound, not generated slop. |
| Siyaphila (UCT Health Systems Hackathon 2026, win) | https://news.uct.ac.za/article/-2026-04-22-encouraging-health-adherence | Adherence app that uses AI to flag patients at risk of non-adherence (TB/HIV) | A named disease and users, an AI early-warning angle, and a planned low-cost WhatsApp version. |
| TeleXHealth (Hack Aging Australia 2015, winner; old) | https://www.cio.com/article/214116/telexhealth-wins-australia-s-hack-aging-hackathon.html | Elderly phone in BP, weight and sugar by an automated phone call. Family and doctor see a dashboard. | Zero-app interface for elderly users and a carer loop. Picked from 18+ entries by a 7-person expert panel. |
| Team Void (SIH 2024, winner; prize not stated) | https://kjssc.somaiya.edu.in/en/view-announcement/665 | Solution for the ministry statement "Queuing models in OPDs / beds / admissions" | Matched an official statement exactly. Project details were not on the page. |
| PillSnap (SGHackItRX 2025, 1st runner-up) | https://www.sutd.edu.sg/achievements-listing/1st-runner-up-in-sghackitrx-2025-pillsnap | Photo-based multi-pill identification for pharmacists | Required a pharmacist on the team, so the problem was domain-grounded. |
| Aarogyamitra (MindSprint 2025, 1st national) | https://apollouniversity.edu.in/media-coverage/apollo-university-students-shine-at-national-hackathon/ | Voice, offline, multilingual rural symptom check | Offline, voice and local language for low-access users (from knowledge/winners/health.md). |
| Headhome (Google Solution Challenge 2023, top 3) | https://cmlabs.co/en-id/news/google-solution-challenge-2023 | App to help dementia patients get home | A concrete carer pain point (from knowledge/winners/health.md). |

Unconfirmed, so don't cite as winners:
- Dawai Dost: a LinkedIn post claims 1st at Bharat Bricks Hacks 2026 for a voice-first prescription aid. Self-reported.
- Anadose: MedHacks 2017 track win; sources conflict on the track.
- RemindRx: "Best Health Tech Hack" at an unnamed event.
- MediTrackr (Stevens): no prize stated.
- Agastya (reads Kannada and Hindi prescriptions) and SmartCare/AarogyaQueue (HackNagpur): project pages only.
- Queue-reduction figures such as "40%" in the queue projects are design claims, not measured.

I did not find a confirmed winner for a PHC queue project in this window, other than Team Void.

## What most teams will build (avoid these)
1. Medicine reminder app with push or alarm notifications and a caregiver SMS if a dose is missed. This is the default for statement 1 (RemindRx, Vela, PillHero and Medi-Mate all look like this).
2. Prescription OCR plus an LLM that turns it into a schedule. It is now common, so alone it will not stand out.
3. OPD token or queue app with a live board, plus an "AI triage by severity" ranking with a "-40% wait" claim.
4. A generic symptom chatbot or "AI health assistant" for statement 3.
5. A dashboard of adherence charts. Judges don't see elderly users looking at charts.

## Judging criteria to what full marks looks like
- **Technical execution (30%, the biggest weight).** One end-to-end flow that works live on a laptop, offline-safe. Use pre-seeded AI results, since the demo can't depend on Wi-Fi or an API key. Be able to say which part is AI.
- **Problem understanding and impact (25%).** One named person (for example, a 72-year-old in Jayanagar living alone, with a daughter at work). Add one sourced number and one clear statement of what happens when a dose is missed. Say "demo data" on screen.
- **Innovation (20%).** Name the obvious reminder app and say in one line why this differs. Change the interaction, not the features: no app for the patient, only voice, a photo or a phone call.
- **UX and accessibility (15%).** Large type, high contrast, one-tap confirm, Kannada and Hindi with voice, and a tested no-literacy path. This is the same thing the sponsor track rewards.
- **Pitch (10%).** The problem in one human sentence, the wow by 0:45, end on impact, stay inside 3 minutes.

## Our stand-out levers (ranked)
1. **A zero-app, elder-first interaction, shown on screen in the first 30 seconds.** Examples: a Kannada voice prompt ("Amma, BP maathre tegedukolli"), then a one-tap or spoken "done". That wins the Accessible design track and answers "will they actually use it?" Win for TeleXHealth and Aarogyamitra was the same kind of move.
2. **Escalation logic the family really sees.** Missed dose triggers a gentle repeat, then a call or WhatsApp-style message to the daughter, then a doctor flag for a pattern. Show the whole ladder happening live (a simulated clock helps).
3. **Gemini-based photo of the pill strip or prescription to a verified schedule, with human confirmation.** Pre-seed the results for the demo records. Keep a "checks drug interactions and confusing look-alike pills" safety line, which is the RxGuardian story. This earns the GenAI track.
4. **A personal story and one sourced number.** Open with the grandmother or parent story (RxGuardian's lesson) and add one cited India statistic on non-adherence. Do not invent a figure.
5. **Deployed link, clean README, 3-minute video, "synthetic data" label.** These are cheap points for completeness. Record the backup video early.
6. **Prepared honest answers** to the playbook's tough questions: privacy and consent for family alerts, no medical advice (the app checks a doctor's prescription only), cost (free tiers, no hardware).
