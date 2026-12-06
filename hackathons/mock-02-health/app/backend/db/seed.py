"""Create and fill the IronPlate DB. Run from app/backend: python3 db/seed.py [path/to/test.db]
Drops and recreates the DB, so every run gives the same result. Ends with a self-check.

Data:
- foods: iron values hand-entered from IFCT 2017 (see FOODS). Real data, cited.
- dishes / recipes / swaps: our assumptions, shown to the user in "How we counted".
- person 1 (Savitha) and her 6 lunches: SYNTHETIC demo data.
- ai_cache: answers for the 3 demo photos, loaded from demo_ai_cache.json.
"""
import json, os, sqlite3, sys
from pathlib import Path

HERE = Path(__file__).parent
DEMO = HERE / "demo"  # demo photos, photos.json, CREDITS.md
# Only read argv when run directly: under `uvicorn main:app`, argv[1] would be "main:app".
DB = Path(sys.argv[1] if __name__ == "__main__" and len(sys.argv) > 1
          else os.environ.get("DB_PATH", HERE / "app.db"))

PERSON = (1, "Savitha", "ಸವಿತಾ", 32, "Peenya, Bengaluru", "ಪೀಣ್ಯ, ಬೆಂಗಳೂರು",
          "Tailor, garment unit", "ಟೈಲರ್, ಗಾರ್ಮೆಂಟ್ ಕಾರ್ಖಾನೆ", 1, "2026-12-01T09:00:00+05:30")

# Source: Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. Indian Food Composition Tables 2017.
# NIN-ICMR, Hyderabad. https://nin.res.in/ebooks/IFCT2017.pdf, Table 5 "Minerals and trace elements",
# Iron (Fe) column, mg per 100 g edible portion (mean; the ± SD is dropped). Read from the PDF on 2026-12-06,
# every value checked against the rendered page. Page = printed page number, PDF page index in brackets.
# Not in IFCT 2017, so left out: roasted Bengal gram (hurigadale uses B001, see RECIPES) and dill leaves.
FOODS = [  # (id, name_en, name_kn, ifct_name, ifct_code, ifct_page, iron_mg_per_100g)
    (1, "Rice (raw, milled)", "ಅಕ್ಕಿ", "Rice, raw, milled (Oryza sativa)", "A015", "113 (PDF 151)", 0.65),
    (2, "Ragi (finger millet)", "ರಾಗಿ", "Ragi (Eleusine coracana)", "A010", "113 (PDF 151)", 4.62),
    (3, "Jowar (sorghum)", "ಜೋಳ", "Jowar (Sorghum vulgare)", "A005", "113 (PDF 151)", 3.95),
    (4, "Bajra (pearl millet)", "ಸಜ್ಜೆ", "Bajra (Pennisetum typhoideum)", "A003", "113 (PDF 151)", 6.42),
    (5, "Wheat flour (atta)", "ಗೋಧಿ ಹಿಟ್ಟು", "Wheat flour, atta (Triticum aestivum)", "A019", "115 (PDF 153)", 4.10),
    (6, "Wheat semolina (rava)", "ರವೆ", "Wheat, semolina (Triticum aestivum)", "A022", "115 (PDF 153)", 2.98),
    (7, "Rice flakes (avalakki)", "ಅವಲಕ್ಕಿ", "Rice flakes (Oryza sativa)", "A011", "113 (PDF 151)", 4.46),
    (8, "Bengal gram, whole", "ಕಡಲೆ ಕಾಳು", "Bengal gram, whole (Cicer arietinum)", "B002", "115 (PDF 153)", 6.78),
    (9, "Bengal gram dal", "ಕಡಲೆ ಬೇಳೆ", "Bengal gram, dal (Cicer arietinum)", "B001", "115 (PDF 153)", 6.08),
    (10, "Toor dal (red gram)", "ತೊಗರಿ ಬೇಳೆ", "Red gram, dal (Cajanus cajan)", "B021", "117 (PDF 155)", 3.90),
    (11, "Urad dal (black gram)", "ಉದ್ದಿನ ಬೇಳೆ", "Black gram, dal (Phaseolus mungo)", "B003", "115 (PDF 153)", 4.67),
    (12, "Green gram, whole", "ಹೆಸರು ಕಾಳು", "Green gram, whole (Vigna radiata)", "B011", "115 (PDF 153)", 4.89),
    (13, "Horse gram (huruli)", "ಹುರುಳಿ ಕಾಳು", "Horse gram, whole (Dolichos biflorus)", "B012", "115 (PDF 153)", 8.76),
    (14, "Rajma, red", "ರಾಜ್ಮಾ", "Rajmah, red (Phaseolus vulgaris)", "B020", "117 (PDF 155)", 6.13),
    (15, "Cowpea, brown (alasande)", "ಅಲಸಂದೆ", "Cowpea, brown (Vigna catjang)", "B005", "115 (PDF 153)", 5.90),
    (16, "Soya bean, white", "ಸೋಯಾಬೀನ್", "Soybean, white (Glycine max)", "B025", "117 (PDF 155)", 8.22),
    (17, "Amaranth leaves (dantu soppu)", "ದಂಟಿನ ಸೊಪ್ಪು", "Amaranth leaves, green (Amaranthus gangeticus)", "C002", "117 (PDF 155)", 4.64),
    (18, "Spinach (palak)", "ಪಾಲಕ್ ಸೊಪ್ಪು", "Spinach (Spinacia oleracea)", "C033", "121 (PDF 159)", 2.95),
    (19, "Fenugreek leaves (menthya)", "ಮೆಂತ್ಯ ಸೊಪ್ಪು", "Fenugreek leaves (Trigonella foenum graecum)", "C020", "119 (PDF 157)", 5.69),
    (20, "Drumstick leaves (nugge)", "ನುಗ್ಗೆ ಸೊಪ್ಪು", "Drumstick leaves (Moringa oleifera)", "C019", "119 (PDF 157)", 4.56),
    (21, "Cabbage", "ಎಲೆಕೋಸು", "Cabbage, green (Brassica oleracea var. capitata f. alba)", "C015", "119 (PDF 157)", 0.35),
    (22, "Potato", "ಆಲೂಗಡ್ಡೆ", "Potato, brown skin, big (Solanum tuberosum)", "F006", "135 (PDF 173)", 0.57),
    (23, "Tomato (ripe)", "ಟೊಮೇಟೊ", "Tomato, ripe, local (Solanum lycopersicum)", "D076", "127 (PDF 165)", 0.30),
    (24, "Onion", "ಈರುಳ್ಳಿ", "Onion, big (Allium cepa)", "G017", "139 (PDF 177)", 0.43),
    (25, "Brinjal", "ಬದನೆಕಾಯಿ", "Brinjal - all varieties (Solanum melongena)", "D031", "123 (PDF 161)", 0.37),
    (26, "Groundnut", "ಕಡಲೆಕಾಯಿ", "Ground nut (Arachis hypogaea)", "H012", "141 (PDF 179)", 3.44),
    (27, "Sesame seeds, white (ellu)", "ಬಿಳಿ ಎಳ್ಳು", "Gingelly seeds, white (Sesamum indicum)", "H011", "141 (PDF 179)", 15.04),
    (28, "Garden cress seeds (alvi)", "ಅಳವಿ ಬೀಜ", "Garden cress, seeds (Lepidium sativum)", "H008", "141 (PDF 179)", 17.20),
    (29, "Egg (hen, whole)", "ಮೊಟ್ಟೆ", "Egg, poultry, whole, raw", "M001", "147 (PDF 185)", 1.82),
    (30, "Chicken (leg, skinless)", "ಕೋಳಿ ಮಾಂಸ", "Chicken, poultry, leg, skinless", "N001", "147 (PDF 185)", 1.27),
    (31, "Mackerel (bangude)", "ಬಂಗುಡೆ ಮೀನು", "Mackerel (Rastrelliger kanagurta)", "P034", "159 (PDF 197)", 1.46),
    (32, "Jaggery", "ಬೆಲ್ಲ", "Jaggery, cane (Saccharum officinarum)", "I001", "143 (PDF 181)", 4.63),
    (33, "Cow milk (whole)", "ಹಸುವಿನ ಹಾಲು", "Milk, whole, Cow", "L002", "145 (PDF 183)", 0.15),
]

DISHES = [  # (id, name_en, name_kn, serving_en, serving_kn, kind). Ids are in the AI cache key: don't renumber.
    (1, "Rice", "ಅನ್ನ", "1 cup cooked", "1 ಕಪ್ ಅನ್ನ", "staple"),
    (2, "Ragi mudde", "ರಾಗಿ ಮುದ್ದೆ", "1 ball", "1 ಮುದ್ದೆ", "staple"),
    (3, "Chapati", "ಚಪಾತಿ", "2 chapatis", "2 ಚಪಾತಿ", "staple"),
    (4, "Idli", "ಇಡ್ಲಿ", "2 idlis", "2 ಇಡ್ಲಿ", "staple"),
    (5, "Dosa", "ದೋಸೆ", "1 dosa", "1 ದೋಸೆ", "staple"),
    (6, "Avalakki", "ಅವಲಕ್ಕಿ", "1 plate", "1 ಪ್ಲೇಟ್", "staple"),
    (7, "Uppittu", "ಉಪ್ಪಿಟ್ಟು", "1 plate", "1 ಪ್ಲೇಟ್", "staple"),
    (8, "Sambar", "ಸಾಂಬಾರ್", "1 bowl", "1 ಬಟ್ಟಲು", "curry"),
    (9, "Rasam", "ಸಾರು", "1 bowl", "1 ಬಟ್ಟಲು", "curry"),
    (10, "Dal", "ಬೇಳೆ", "1 bowl", "1 ಬಟ್ಟಲು", "curry"),
    (11, "Cabbage palya", "ಎಲೆಕೋಸು ಪಲ್ಯ", "½ cup", "½ ಕಪ್", "side"),
    (12, "Potato palya", "ಆಲೂಗಡ್ಡೆ ಪಲ್ಯ", "½ cup", "½ ಕಪ್", "side"),
    (13, "Soppu palya", "ಸೊಪ್ಪಿನ ಪಲ್ಯ", "1 cup", "1 ಕಪ್", "side"),
    (14, "Huruli saaru", "ಹುರುಳಿ ಸಾರು", "1 bowl", "1 ಬಟ್ಟಲು", "curry"),
    (15, "Kadale usli", "ಕಡಲೆ ಉಸ್ಲಿ", "1 cup", "1 ಕಪ್", "side"),
    (16, "Roasted chana", "ಹುರಿಗಡಲೆ", "1 handful", "1 ಹಿಡಿ", "snack"),
    (17, "Boiled egg", "ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ", "1 egg", "1 ಮೊಟ್ಟೆ", "side"),
    (18, "Ellu unde", "ಎಳ್ಳುಂಡೆ", "1 ball", "1 ಉಂಡೆ", "snack"),
    (19, "Tea", "ಟೀ", "1 glass", "1 ಲೋಟ", "drink"),
]

NO_ROASTED = "IFCT 2017 lists no roasted Bengal gram, so the raw Bengal gram dal value (B001) is used."
RECIPES = {  # dish_id: [(ifct_code, raw grams per serving, note)]
    1: [("A015", 60, None)],
    2: [("A010", 80, None)],
    3: [("A019", 60, None)],
    4: [("A015", 40, None), ("B003", 15, None)],
    5: [("A015", 45, None), ("B003", 12, None)],
    6: [("A011", 50, None), ("G017", 20, None), ("H012", 10, None)],
    7: [("A022", 50, None), ("G017", 20, None)],
    8: [("B021", 25, None), ("D076", 30, None), ("G017", 20, None), ("D031", 30, None)],
    9: [("B021", 10, None), ("D076", 40, None)],
    10: [("B021", 30, None)],
    11: [("C015", 80, None)],
    12: [("F006", 100, None)],
    13: [("C002", 100, None)],
    14: [("B012", 30, None), ("D076", 20, None)],
    15: [("B002", 40, None)],
    16: [("B001", 30, NO_ROASTED)],
    17: [("M001", 50, None)],
    18: [("H011", 15, None), ("I001", 10, None)],
    19: [("L002", 50, None)],
}

SAME_COST = ("Costs about the same", "ಖರ್ಚು ಸುಮಾರು ಅಷ್ಟೇ")
GREENS = ("Greens are among the cheapest vegetables", "ಸೊಪ್ಪು ಅಗ್ಗದ ತರಕಾರಿಗಳಲ್ಲಿ ಒಂದು")
HORSE_GRAM = ("Horse gram is a low-cost pulse", "ಹುರುಳಿ ಕಡಿಮೆ ಬೆಲೆಯ ಕಾಳು")
FEW_RUPEES = ("A few rupees", "ಕೆಲವೇ ರೂಪಾಯಿ")
SWAPS = [  # (id, kind, from_dish_id, to_dish_id, title_en, title_kn, (cost_note_en, cost_note_kn)). No rupee prices: unverified.
    (1, "replace", 1, 2, "Swap rice for ragi mudde", "ಅನ್ನದ ಬದಲು ರಾಗಿ ಮುದ್ದೆ", SAME_COST),
    (2, "replace", 11, 13, "Swap cabbage palya for soppu palya", "ಎಲೆಕೋಸು ಪಲ್ಯದ ಬದಲು ಸೊಪ್ಪಿನ ಪಲ್ಯ", GREENS),
    (3, "replace", 12, 13, "Swap potato palya for soppu palya", "ಆಲೂಗಡ್ಡೆ ಪಲ್ಯದ ಬದಲು ಸೊಪ್ಪಿನ ಪಲ್ಯ", GREENS),
    (4, "replace", 9, 14, "Swap rasam for huruli saaru", "ಸಾರಿನ ಬದಲು ಹುರುಳಿ ಸಾರು", HORSE_GRAM),
    (5, "replace", 4, 2, "Try ragi mudde instead of idli", "ಇಡ್ಲಿಯ ಬದಲು ರಾಗಿ ಮುದ್ದೆ", SAME_COST),
    (6, "add", None, 16, "Add a handful of roasted chana (hurigadale)", "ಒಂದು ಹಿಡಿ ಹುರಿಗಡಲೆ ಸೇರಿಸಿ", FEW_RUPEES),
    # Plan had "add ellu unde" here: at a fixed +2.7 mg it always outranked roasted chana (+1.8) and pushed it out of the top 3.
    (7, "replace", 10, 14, "Swap plain dal for huruli saaru", "ಬೇಳೆಯ ಬದಲು ಹುರುಳಿ ಸಾರು", HORSE_GRAM),
    (8, "add", None, 17, "Add a boiled egg", "ಒಂದು ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ ಸೇರಿಸಿ", ("If you eat eggs", "ನೀವು ಮೊಟ್ಟೆ ತಿನ್ನುವವರಾದರೆ")),
]

# Savitha's synthetic week: lunches at 13:00 IST, entered by hand (no photo).
MEALS = [  # (id, created_at, had_tea_coffee, [(dish_id, servings)])
    (1, "2026-12-01T13:00:00+05:30", 1, [(1, 1.5), (8, 1), (11, 1)]),
    (2, "2026-12-02T13:00:00+05:30", 1, [(1, 1.5), (9, 1), (12, 1)]),
    (3, "2026-12-03T13:00:00+05:30", 0, [(3, 1), (10, 1)]),
    (4, "2026-12-04T13:00:00+05:30", 1, [(1, 1.5), (8, 1)]),
    (5, "2026-12-05T13:00:00+05:30", 1, [(4, 1.5), (8, 1)]),
    (6, "2026-12-06T13:00:00+05:30", 0, [(1, 1.5), (8, 1), (13, 1)]),
]


def dish_list_json(con):
    """The dish list text sent with every identify prompt. It is part of the ai_cache key,
    so main.py must call this exact function (brief/contract.md)."""
    rows = con.execute("SELECT id, name_en, serving_en FROM dishes "
                       "WHERE kind != 'drink' OR name_en IN ('Tea', 'Coffee') ORDER BY id")
    return json.dumps([{"id": i, "name": n, "serving": s} for i, n, s in rows], sort_keys=True, ensure_ascii=False)


def dish_iron(con):
    """{dish_id: iron mg per serving, unrounded} = sum(grams / 100 * iron_mg_per_100g)."""
    return dict(con.execute("SELECT di.dish_id, SUM(di.grams / 100.0 * f.iron_mg_per_100g) "
                            "FROM dish_ingredients di JOIN foods f ON f.id = di.food_id GROUP BY di.dish_id"))


def main():
    import ai  # backend/ai.py (main.py puts backend/ on sys.path)
    DB.unlink(missing_ok=True)
    con = sqlite3.connect(DB)
    con.executescript((HERE / "schema.sql").read_text())
    con.execute("INSERT INTO persons VALUES (?,?,?,?,?,?,?,?,?,?)", PERSON)
    con.executemany("INSERT INTO foods VALUES (?,?,?,?,?,?,?)", FOODS)
    con.executemany("INSERT INTO dishes VALUES (?,?,?,?,?,?)", DISHES)
    food_id = {code: fid for fid, _, _, _, code, _, _ in FOODS}
    con.executemany("INSERT INTO dish_ingredients VALUES (?,?,?,?)",
                    [(d, food_id[code], g, note) for d, rows in RECIPES.items() for code, g, note in rows])
    con.executemany("INSERT INTO swaps VALUES (?,?,?,?,?,?,?,?)", [s[:6] + s[6] for s in SWAPS])
    for mid, created, tea, items in MEALS:
        con.execute("INSERT INTO meals (id, person_id, created_at, meal_type, had_tea_coffee, ai_source, confirmed) "
                    "VALUES (?, 1, ?, 'lunch', ?, 'manual', 1)", (mid, created, tea))
        con.executemany("INSERT INTO meal_items VALUES (?,?,?,NULL)", [(mid, d, s) for d, s in items])

    # Demo AI answers. The key is computed here from the photo bytes and today's dish list, exactly as
    # ai.ask_json(con, "identify", ..., texts=[dish_list_json(con)], images=[photo bytes]) computes it.
    answers = json.loads((HERE / "demo_ai_cache.json").read_text())
    dish_list = dish_list_json(con).encode()
    for a in answers:
        photo = (DEMO / f"{a['photo']}.jpg").read_bytes()
        con.execute("INSERT INTO ai_cache VALUES (?,?)",
                    (ai.cache_key("identify", [dish_list, photo]), json.dumps(a["response"])))
    con.commit()
    check(con, answers)
    counts = {t: con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
              for t in ("persons", "foods", "dishes", "dish_ingredients", "swaps", "meals", "meal_items", "ai_cache")}
    con.close()
    print(f"Seeded {DB}: {counts}")
    placeholders = [a["photo"] for a in answers if a.get("placeholder")]
    if placeholders:
        print(f"WARNING: demo AI answers for {placeholders} are hand-written placeholders, not real Gemini output. "
              "Run db/dump_cache.py with GEMINI_API_KEY before the demo.")


def check(con, answers):
    """Self-check from the plan. Thresholds mirror main.py: target 29/3 mg, low < 50 %, good >= 90 %."""
    target = round(29 / 3, 1)
    pct = lambda mg: round(100 * mg / target)
    iron = dish_iron(con)
    meal = lambda items: sum(iron[d] * s for d, s in items)

    assert con.execute("SELECT COUNT(*) FROM foods WHERE ifct_code != '' AND ifct_page != ''").fetchone()[0] >= 25
    assert all(iron.get(d, 0) > 0 for d, *_ in DISHES), "every dish needs iron > 0"
    base = meal([(1, 1.5), (8, 1), (11, 1)])  # plan baseline: rice 1.5 + sambar 1 + cabbage palya 1
    assert pct(base) < 50, base
    assert base + (iron[2] - iron[1]) * 1.5 + iron[16] >= 2 * base, "swaps 1 + 6 must at least double the baseline"

    dish_ids = set(iron)
    for a in answers:
        assert (DEMO / f"{a['photo']}.jpg").exists() and {i["dish_id"] for i in a["response"]["items"]} <= dish_ids
    lunch = next(a for a in answers if a["photo"] == "lunch_rice")["response"]["items"]
    demo = meal([(i["dish_id"], i["servings"]) for i in lunch])
    rice = next(i["servings"] for i in lunch if i["dish_id"] == 1)
    after = demo + (iron[2] - iron[1]) * rice + iron[16]
    assert pct(demo) < 50 and pct(after) >= 90, (demo, after)

    week = [meal(con.execute("SELECT dish_id, servings FROM meal_items WHERE meal_id=?", (m,)).fetchall())
            for m, *_ in MEALS]
    low = sum(pct(mg) < 50 for mg in week)
    print(f"Self-check OK. Baseline {base:.2f} mg ({pct(base)}%). Demo lunch_rice {demo:.2f} mg ({pct(demo)}%), "
          f"with swaps 1+6 {after:.2f} mg ({pct(after)}%). Seeded week: {low} of {len(week)} low "
          f"(with today's low demo meal: {low + 1} of {len(week) + 1}).")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE.parent))
    main()
