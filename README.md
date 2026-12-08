# HackForge

A multi-agent system built on Claude Code that takes a hackathon problem statement and helps a solo developer research, plan, build, test and pitch a project in 24 hours.

Built by Tanush (BTech CS, BMS College of Engineering, Bengaluru).

## How it works

```
/hackathon <event> learn|compete
  researcher ‖ winning-patterns  →  planner  →  you approve the idea
  →  database  →  backend ‖ frontend  →  tester (fix, retest)  →  judge + pitch
```

- **Orchestrator** ([`CLAUDE.md`](CLAUDE.md)) coordinates eight specialist agents in [`.claude/agents/`](.claude/agents): researcher, winning-patterns, planner, database, backend, frontend, tester, judge.
- Agents hand work to each other through files in each event's `brief/` folder, so every step is reviewable.
- **Two modes:** Learn explains every step (practice runs); Compete optimises only for a working, winning demo.
- **Demo-safe by design:** pre-seeded AI answers so the demo works with no API key or Wi-Fi, honest fallbacks, a URL per screen.

## Projects built with HackForge

| Project | What it is | Folder |
|---|---|---|
| **TraceBackAI** | Campus lost and found: found items stay hidden, and you get one back only by proving it's yours | [`hackathons/traceback-ai`](hackathons/traceback-ai) |
| **IronPlate** | Photo of an everyday Indian meal → its iron, cheap local swaps, and a nudge to get a free Hb test (full `/hackathon` mock run, judge score 6.75/10) | [`hackathons/mock-02-health`](hackathons/mock-02-health) |
| **ProofClose** | Civic complaints close only when an "after" photo proves the fix (practice run) | [`hackathons/practice-01-civic-v2`](hackathons/practice-01-civic-v2) |

## Repository map

| Folder | Contents |
|---|---|
| [`.claude/agents/`](.claude/agents) | The eight agent definitions |
| [`.claude/skills/hackathon/`](.claude/skills/hackathon) | The `/hackathon` pipeline command |
| [`templates/fullstack/`](templates/fullstack) | Tested starter app: React + Vite + Tailwind, FastAPI + SQLite, Gemini with offline demo cache |
| [`knowledge/`](knowledge) | Judging and pitch playbooks, 64 confirmed past winners in 6 themes |
| [`hackathons/`](hackathons) | One folder per event: `brief/` (research → plan → contract → reports), `app/`, `pitch/` |
| [`docs/learning/`](docs/learning) | Lesson notes written while building this |
| [`references/design-md/`](references/design-md) | DESIGN.md style guides ([VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md), MIT) |

## Roadmap

- [x] Week 1 — eight agents, orchestrator, `/hackathon` command, first practice run
- [x] Week 2 — full-stack template, judging and pitch playbooks, past-winners knowledge base
- [x] Week 3 — full `/hackathon` mock run (IronPlate, every agent end to end), fixes from it folded back into the agents and template, TraceBackAI built
- [ ] Next — first real hackathon in compete mode
