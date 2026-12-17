-- Жилийн сүүлийн (12/31 23:59, worker.js → scheduled) өрөөний хуулбар. items — тэр үеийн room_items (JSON)

CREATE TABLE room_album (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL REFERENCES units (id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  items TEXT NOT NULL,
  UNIQUE (unit_id, year)
);
