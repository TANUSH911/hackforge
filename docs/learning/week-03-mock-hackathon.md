# Week 3 — The first full mock hackathon

We ran the whole `/hackathon` pipeline on `mock-02-health` (compete mode) and built **IronPlate**: a photo of a meal → its iron (real IFCT 2017 values), cheap local swaps, and a nudge to get a free Hb test. Tester: DEMO-READY. Judge: 6.75/10, about 8th of 50 (ProofClose, the practice run, scored 5.7).

## What the run taught us (and what we changed)
| What went wrong | Fix now in the system |
|---|---|
| You rejected the first idea twice; the planner's options were too alike | Planner gives 3 genuinely different ideas, one from an everyday ignored problem |
| The research covered the dropped problem, so the pitch had few sources | Skill re-runs the researcher when the approved idea changes |
| No API key, so the "AI" answers were hand-written | Skill asks for a free Gemini key at the start; hand-written answers are labelled "saved demo answer" |
| The plan's demo numbers didn't match the real data | Plan numbers are marked ≈ estimates; contract and seed numbers win |
| The planner left downloads for you to do at hour 0 | "Do it, don't delegate it": agents fetch files and check licences themselves |
| A deploy with no env vars would show mock data | Mock mode is opt-in (`VITE_USE_MOCK=true`) |
| `.env` was never loaded by the template backend | `main.py` loads `backend/.env` on start |
| A browser call with no timeout hung the tester for 4 hours | Tester times out every call and saves its report as it goes |
| A double-click turned the wow swap off again | Tester caught it: always double-click the demo path |

## Concept: why a contract beats a plan
The plan is written before any data exists, so its numbers are guesses. The database agent computes the real numbers and writes them into `brief/contract.md`. Every later agent (backend, frontend, tester, judge) trusts the contract. One source of truth means the halves can be built in parallel and still fit.

## Left for you (needs your accounts)
Real Gemini run with your key, record the 3-minute video, deploy (Render + Vercel), have a Kannada speaker read the screens.
