-- Айлын 3D өрөөнд байрлуулсан тавилга. Өрөө тоотынх (хэрэглэгчийнх биш); өрөөний хэлбэр, тавилгын жагсаалт кодонд
-- item — тавилгын нэр ('sofa', 'bed' ...), x, z — шалны нүд (0–7), rotation — 0..3 (×90°)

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
