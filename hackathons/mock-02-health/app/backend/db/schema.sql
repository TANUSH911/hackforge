-- IronPlate schema (SQLite). Rebuilt from scratch by db/seed.py. Field names are the API contract (brief/contract.md).

CREATE TABLE persons (
  id             INTEGER PRIMARY KEY,
  name           TEXT NOT NULL,
  name_kn        TEXT NOT NULL,
  age            INTEGER NOT NULL,
  area           TEXT NOT NULL,
  area_kn        TEXT NOT NULL,
  occupation     TEXT NOT NULL,
  occupation_kn  TEXT NOT NULL,
  synthetic      INTEGER NOT NULL DEFAULT 1,      -- 1 = invented demo persona
  created_at     TEXT NOT NULL                    -- IST, e.g. 2026-12-01T09:00:00+05:30
);

-- Iron values hand-entered from IFCT 2017 Table 5 (raw edible portion, mg per 100 g).
CREATE TABLE foods (
  id                INTEGER PRIMARY KEY,
  name_en           TEXT NOT NULL,
  name_kn           TEXT NOT NULL,
  ifct_name         TEXT NOT NULL,                -- the food name exactly as printed in IFCT 2017
  ifct_code         TEXT NOT NULL UNIQUE,         -- e.g. A015
  ifct_page         TEXT NOT NULL,                -- printed page, PDF page in brackets: "113 (PDF 151)"
  iron_mg_per_100g  REAL NOT NULL CHECK (iron_mg_per_100g >= 0)
);

CREATE TABLE dishes (
  id          INTEGER PRIMARY KEY,
  name_en     TEXT NOT NULL UNIQUE,
  name_kn     TEXT NOT NULL,
  serving_en  TEXT NOT NULL,                      -- one serving, e.g. "1 cup cooked"
  serving_kn  TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('staple','curry','side','snack','drink'))
);

-- Our recipe assumption: raw grams of each food in one serving.
CREATE TABLE dish_ingredients (
  dish_id  INTEGER NOT NULL REFERENCES dishes(id),
  food_id  INTEGER NOT NULL REFERENCES foods(id),
  grams    REAL NOT NULL CHECK (grams > 0),
  note     TEXT,                                  -- shown in "How we counted" when the IFCT match is not exact
  PRIMARY KEY (dish_id, food_id)
);

CREATE TABLE swaps (
  id            INTEGER PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('replace','add')),
  from_dish_id  INTEGER REFERENCES dishes(id),    -- NULL for kind = 'add'
  to_dish_id    INTEGER NOT NULL REFERENCES dishes(id),
  title_en      TEXT NOT NULL,
  title_kn      TEXT NOT NULL,
  cost_note_en  TEXT NOT NULL,
  cost_note_kn  TEXT NOT NULL,
  CHECK ((kind = 'replace') = (from_dish_id IS NOT NULL))
);

CREATE TABLE meals (
  id              INTEGER PRIMARY KEY,
  person_id       INTEGER NOT NULL REFERENCES persons(id),
  created_at      TEXT NOT NULL,                  -- IST ISO 8601 with offset: 2026-12-01T13:00:00+05:30
  meal_type       TEXT NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner')),
  photo           BLOB,                           -- uploaded image bytes; NULL for demo photos and seeded meals
  demo_photo      TEXT,                           -- demo photo key, e.g. 'lunch_rice'
  had_tea_coffee  INTEGER,                        -- 1 yes, 0 no, NULL not answered yet
  ai_source       TEXT NOT NULL CHECK (ai_source IN ('cache','gemini','unavailable','manual')),
  confirmed       INTEGER NOT NULL DEFAULT 0,     -- 1 once the user has fixed/confirmed items (PUT)
  unknown_json    TEXT NOT NULL DEFAULT '[]'      -- JSON list of dish names seen but not counted
);
CREATE INDEX meals_person_created ON meals (person_id, created_at);  -- GET /persons/1/week

CREATE TABLE meal_items (
  meal_id     INTEGER NOT NULL REFERENCES meals(id),
  dish_id     INTEGER NOT NULL REFERENCES dishes(id),
  servings    REAL NOT NULL CHECK (servings BETWEEN 0.5 AND 3),
  confidence  REAL CHECK (confidence BETWEEN 0 AND 1),  -- NULL when added or edited by hand
  PRIMARY KEY (meal_id, dish_id)
);

-- key = sha256(kind + inputs); response_json = the validated AI output. Unchanged from the template.
CREATE TABLE ai_cache (
  key            TEXT PRIMARY KEY,
  response_json  TEXT NOT NULL
);
