"""Run the demo photos through real Gemini and save the answers to db/demo_ai_cache.json.
Run from app/backend with a key:  GEMINI_API_KEY=... .venv/bin/python db/dump_cache.py
Re-run after any change to a dish id, name or serving (the dish list is part of the prompt and the cache key).
Uses a throwaway DB in a temp dir, so the app DB is never touched. Writes nothing unless every photo succeeds.
Needs main.py to define IDENTIFY_PROMPT and valid_identify (brief/contract.md)."""
import json, os, sqlite3, sys, tempfile
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path[:0] = [str(HERE.parent), str(HERE)]
os.environ["DB_PATH"] = str(Path(tempfile.mkdtemp()) / "dump.db")  # before main/seed read it
os.environ.pop("RESEED", None)

import main, ai, seed  # noqa: E402  (main also loads backend/.env)

if not os.environ.get("GEMINI_API_KEY"):
    sys.exit("GEMINI_API_KEY is not set (env or backend/.env). Nothing written.")
seed.main()
con = sqlite3.connect(seed.DB)
con.execute("DELETE FROM ai_cache")  # drop the seeded answers so ask_json really calls Gemini
con.commit()
dish_list = seed.dish_list_json(con)
model = os.environ.get("GEMINI_MODEL", ai.DEFAULT_MODEL)
rows = []
for p in json.loads((seed.DEMO / "photos.json").read_text()):
    photo = (seed.DEMO / f"{p['key']}.jpg").read_bytes()
    out, src = ai.ask_json(con, "identify", main.IDENTIFY_PROMPT, main.valid_identify,
                           texts=[dish_list], images=[photo])
    if src != "gemini":
        sys.exit(f"{p['key']}: no valid Gemini answer (source={src}). Nothing written.")
    print(p["key"], json.dumps(out, ensure_ascii=False))
    rows.append({"photo": p["key"], "placeholder": False,
                 "note": f"Real {model} answer, dumped {date.today().isoformat()}.", "response": out})
(HERE / "demo_ai_cache.json").write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n")
print(f"Wrote {len(rows)} answers to {HERE / 'demo_ai_cache.json'}. Check they make sense, then re-seed.")
