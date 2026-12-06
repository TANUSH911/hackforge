"""Backend self-check: the contract's demo numbers, errors and AI fallbacks. Run from app/backend:
    .venv/bin/python selfcheck.py
Uses a throwaway DB in a temp dir. Gemini is faked (never called), so it runs offline with no key."""
import os, sys, tempfile
from pathlib import Path

os.environ["DB_PATH"] = str(Path(tempfile.mkdtemp()) / "selfcheck.db")  # before main/seed read it
os.environ["GEMINI_API_KEY"] = ""  # wins over backend/.env: no real AI calls
os.environ.pop("RESEED", None)
sys.path.insert(0, str(Path(__file__).parent))

from fastapi.testclient import TestClient  # noqa: E402  (httpx is installed by google-genai)
import ai, main  # noqa: E402

c = TestClient(main.app)
texts = []


def ok(r, status):
    assert r.status_code == status, (r.request.url, r.status_code, r.text)
    texts.append(r.text)
    return r.json()


# Main demo (contract "Demo script numbers"), all from the saved demo answers.
m = ok(c.post("/api/meals", data={"demo_photo": "lunch_rice", "meal_type": "lunch"}), 201)
assert (m["id"], m["ai_source"], m["iron_mg"], m["pct"], m["level"]) == (7, "cache", 2.9, 30, "low"), m
assert [(s["id"], s["gain_mg"]) for s in m["swaps"]] == [(1, 5.0), (4, 2.2), (6, 1.8)]
assert round(100 * (m["iron_mg"] + 5.0 + 1.8) / m["target_mg"]) >= 90, "ragi + chana must turn the bar green"
m = ok(c.put("/api/meals/7", json={"had_tea_coffee": True}), 200)
assert [t["key"] for t in m["tips"]] == ["tea", "vitc"] and m["confirmed"] and len(m["items"]) == 4
w = ok(c.get("/api/persons/1/week"), 200)
assert (w["low_count"], w["total"], w["summary_en"]) == (6, 7, "6 of your last 7 meals were low in iron")
h = ok(c.post("/api/persons/1/hb-check", json={"tired": True, "breathless": True, "heavy_periods": False}), 200)
assert h["level"] == "strongly_suggest" and len(h["reasons_en"]) == 3 and len(h["nurse_card"]["lines_kn"]) == 4
for key, mg, level in (("breakfast_idli", 2.2, "low"), ("ragi_mudde", 11.1, "good")):
    m = ok(c.post("/api/meals", data={"demo_photo": key}), 201)
    assert (m["iron_mg"], m["level"], m["ai_source"]) == (mg, level, "cache"), m

# Plan baseline: rice 1.5 + sambar + cabbage palya is low, and swaps 1 + 6 at least double it.
b = ok(c.put("/api/meals/7", json={"items": [{"dish_id": 1, "servings": 1.5}, {"dish_id": 8, "servings": 1},
                                             {"dish_id": 11, "servings": 1}], "had_tea_coffee": True}), 200)
gain = {s["id"]: s["gain_mg"] for s in b["swaps"]}
assert b["level"] == "low" and b["iron_mg"] + gain[1] + gain[6] >= 2 * b["iron_mg"], b

# Errors.
assert ok(c.put("/api/meals/7", json={"items": [{"dish_id": 99, "servings": 1}], "had_tea_coffee": None}), 422)["detail"] == "Unknown dish id: 99."
assert ok(c.put("/api/meals/7", json={"items": [{"dish_id": 1, "servings": 0.7}], "had_tea_coffee": None}), 422)["detail"].startswith("Servings")
assert ok(c.post("/api/meals", data={"meal_type": "lunch"}), 422)["detail"] == "Send exactly one of photo or demo_photo."
assert ok(c.post("/api/meals", files={"photo": ("a.txt", b"hello", "text/plain")}), 415)
assert ok(c.post("/api/meals", data={"demo_photo": "../seed"}), 404)["detail"] == "Unknown demo photo."

# AI paths with a fake Gemini. Each upload gets new bytes, so it misses the cache.
photo = (main.seed.DEMO / "lunch_rice.jpg").read_bytes()
upload = lambda n: {"photo": ("p.jpg", photo + bytes([n]), "image/jpeg")}
answer = {"is_food": True, "items": [{"dish_id": 1, "servings": 2, "confidence": 0.7},
                                     {"dish_id": 1, "servings": 2, "confidence": 0.9},
                                     {"dish_id": 19, "servings": 1, "confidence": 0.8}], "unknown": [], "drink": "none"}
ai._gemini = lambda prompt, texts, images: answer
m = ok(c.post("/api/meals", files=upload(1)), 201)
assert m["ai_source"] == "gemini" and m["had_tea_coffee"] is True, m  # tea listed as a dish -> had tea
assert [(i["dish_id"], i["servings"], i["confidence"]) for i in m["items"]] == [(1, 3.0, 0.9)]  # merged, capped
assert ok(c.post("/api/meals", files=upload(1)), 201)["ai_source"] == "cache"  # same bytes: saved answer
ai._gemini = lambda *a: {**answer, "items": [{"dish_id": 1, "servings": True, "confidence": 1}]}  # malformed
m = ok(c.post("/api/meals", files=upload(2)), 201)
assert (m["ai_source"], m["items"], m["swaps"], m["tips"]) == ("unavailable", [], [], []), m
m = ok(c.put(f"/api/meals/{m['id']}", json={"items": [{"dish_id": 2, "servings": 1}], "had_tea_coffee": False}), 200)
assert m["ai_source"] == "manual" and m["items"][0]["confidence"] is None
ai._gemini = lambda *a: {**answer, "is_food": False}
before = ok(c.get("/api/persons/1/week"), 200)["meals"][0]["meal_id"]
assert ok(c.post("/api/meals", files=upload(3)), 422)["detail"] == "That doesn't look like a meal. Try another photo."
assert ok(c.get("/api/persons/1/week"), 200)["meals"][0]["meal_id"] == before  # nothing saved

assert not main.valid_identify({**answer, "unknown": ["x"] * 7}) and not main.valid_identify({**answer, "drink": "milk"})
r = TestClient(main.app, raise_server_exceptions=False)
orig, main.seed.dish_iron = main.seed.dish_iron, lambda con: 1 / 0
assert r.get("/api/meals/7").json() == {"detail": "Something went wrong on the server. Try again."}
main.seed.dish_iron = orig

# Copy rule, then reset.
for t in texts:
    assert "anaemi" not in t.lower() and "you have" not in t.lower(), t
assert ok(c.post("/api/demo/reset"), 200) == {"ok": True}
assert ok(c.post("/api/meals", data={"demo_photo": "lunch_rice"}), 201)["id"] == 7
assert ok(c.get("/health"), 200)["cache_rows"] == 3
print(f"selfcheck OK ({len(texts)} responses checked)")
