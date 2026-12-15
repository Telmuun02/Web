CREATE TABLE room_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL REFERENCES units (id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  x INTEGER NOT NULL,
  z INTEGER NOT NULL,
  rotation INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE INDEX room_items_unit ON room_items (unit_id);
