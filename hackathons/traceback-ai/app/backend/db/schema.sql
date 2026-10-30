-- TraceBackAI database. Every timestamp is an ISO 8601 UTC string (seed.iso()).
-- Booleans are stored as 0/1. SQLite ignores foreign keys unless each connection
-- runs PRAGMA foreign_keys=ON, so the backend's db() must run it too.

CREATE TABLE users (
  id               INTEGER PRIMARY KEY,
  name             TEXT NOT NULL,
  email            TEXT NOT NULL UNIQUE,            -- students @bmsce.ac.in; guards may use any domain
  usn              TEXT UNIQUE,                     -- NULL for staff
  role             TEXT NOT NULL CHECK (role IN ('student', 'guard', 'admin')),
  password_hash    TEXT NOT NULL,                   -- see security.py
  salt             TEXT NOT NULL,
  flagged          INTEGER NOT NULL DEFAULT 0 CHECK (flagged IN (0, 1)),
  rejected_claims  INTEGER NOT NULL DEFAULT 0,
  active           INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at       TEXT NOT NULL
);

CREATE TABLE sessions (
  token       TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  created_at  TEXT NOT NULL
);

CREATE TABLE found_items (
  id              INTEGER PRIMARY KEY,
  finder_id       INTEGER NOT NULL REFERENCES users(id),
  category        TEXT NOT NULL,
  title           TEXT NOT NULL,
  colour          TEXT NOT NULL DEFAULT '',
  brand           TEXT NOT NULL DEFAULT '',
  serial          TEXT NOT NULL DEFAULT '',
  hidden_details  TEXT NOT NULL DEFAULT '',
  visible_marks   TEXT NOT NULL DEFAULT '',
  -- [{"id": 1, "q": "...", "expected": "..."}]. Ids restart at 1 for each item. Never send `expected` to students.
  questions_json  TEXT NOT NULL DEFAULT '[]',
  photo           BLOB,
  location        TEXT NOT NULL,                    -- not CHECKed: LOCATIONS are still placeholders
  found_at        TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN
                    ('awaiting_dropoff', 'at_desk', 'reserved', 'returned', 'expired', 'donated', 'disposed')),
  is_id_card      INTEGER NOT NULL DEFAULT 0 CHECK (is_id_card IN (0, 1)),
  usn             TEXT,                             -- ID cards only
  returned_at     TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE vault_items (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  serial      TEXT NOT NULL DEFAULT '',
  marks       TEXT NOT NULL DEFAULT '',
  photo       BLOB,
  qr_token    TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL
);

CREATE TABLE lost_reports (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  category       TEXT NOT NULL,
  description    TEXT NOT NULL,
  colour         TEXT NOT NULL DEFAULT '',
  brand          TEXT NOT NULL DEFAULT '',
  location       TEXT NOT NULL DEFAULT '',
  lost_at        TEXT NOT NULL,
  photo          BLOB,
  vault_item_id  INTEGER REFERENCES vault_items(id) ON DELETE SET NULL,   -- DELETE /vault/{id} must not fail
  status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at     TEXT NOT NULL
);

CREATE TABLE matches (
  id          INTEGER PRIMARY KEY,
  lost_id     INTEGER NOT NULL REFERENCES lost_reports(id),
  found_id    INTEGER NOT NULL REFERENCES found_items(id),
  score       INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  reason      TEXT NOT NULL DEFAULT '',
  source      TEXT NOT NULL CHECK (source IN ('gemini', 'cache', 'fallback')),
  created_at  TEXT NOT NULL,
  UNIQUE (lost_id, found_id)
);

CREATE TABLE claims (
  id                 INTEGER PRIMARY KEY,
  item_id            INTEGER NOT NULL REFERENCES found_items(id),
  user_id            INTEGER NOT NULL REFERENCES users(id),
  description        TEXT NOT NULL,
  answers_json       TEXT NOT NULL DEFAULT '[]',    -- as submitted: [{"question_id", "answer"}]
  -- [{"question_id", "q", "expected", "answer", "verdict", "note"}], served as `answers` by GET /claims/{id}
  per_question_json  TEXT NOT NULL DEFAULT '[]',
  vault_item_id      INTEGER REFERENCES vault_items(id) ON DELETE SET NULL,
  score              INTEGER CHECK (score BETWEEN 0 AND 100),                  -- NULL for ID cards routed by USN
  serial_match       INTEGER CHECK (serial_match IN (0, 1)),                   -- NULL = no serial evidence
  summary            TEXT NOT NULL DEFAULT '',
  ai_source          TEXT CHECK (ai_source IN ('gemini', 'cache', 'fallback', 'unavailable')),
  status             TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'closed', 'handed_over')),
  handover_code      TEXT,
  reject_reason      TEXT,
  decided_by         INTEGER REFERENCES users(id),
  decided_at         TEXT,
  created_at         TEXT NOT NULL
);

CREATE TABLE threads (
  id             INTEGER PRIMARY KEY,
  vault_item_id  INTEGER NOT NULL REFERENCES vault_items(id) ON DELETE CASCADE,
  finder_secret  TEXT NOT NULL,                     -- the finder's private link; JSON field `secret`
  created_at     TEXT NOT NULL
);

CREATE TABLE messages (
  id          INTEGER PRIMARY KEY,
  thread_id   INTEGER NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  from_owner  INTEGER NOT NULL CHECK (from_owner IN (0, 1)),
  body        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

CREATE TABLE notifications (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  text        TEXT NOT NULL,
  link        TEXT,
  read        INTEGER NOT NULL DEFAULT 0 CHECK (read IN (0, 1)),
  created_at  TEXT NOT NULL
);

-- Custody log and audit log. actor_id NULL = the system (expiry sweep).
CREATE TABLE events (
  id          INTEGER PRIMARY KEY,
  item_id     INTEGER REFERENCES found_items(id),
  actor_id    INTEGER REFERENCES users(id),
  action      TEXT NOT NULL CHECK (action IN
                ('logged', 'dropoff_confirmed', 'claim_submitted', 'claim_approved', 'claim_rejected',
                 'handed_over', 'user_flagged', 'expired', 'donated', 'disposed')),
  note        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);

-- key = sha256(kind + texts + images), see ai.cache_key. Two columns only: ai.py inserts with VALUES (?,?).
CREATE TABLE ai_cache (
  key            TEXT PRIMARY KEY,
  response_json  TEXT NOT NULL
);

-- The feed and the expiry sweep filter by status on every load.
CREATE INDEX idx_found_status ON found_items(status, found_at);
-- Every claim attempt check and the claimant history.
CREATE INDEX idx_claims_user ON claims(user_id, item_id);
CREATE INDEX idx_claims_item ON claims(item_id);
-- The UI polls notifications and messages every 10 seconds.
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at);
CREATE INDEX idx_messages_thread ON messages(thread_id);
-- The custody log on each item page.
CREATE INDEX idx_events_item ON events(item_id);
-- A code can only ever point to one claim that is waiting for handover.
CREATE UNIQUE INDEX uq_approved_code ON claims(handover_code) WHERE status = 'approved';
-- Two guards approving at once cannot both give the same item away.
CREATE UNIQUE INDEX uq_approved_item ON claims(item_id) WHERE status = 'approved';
