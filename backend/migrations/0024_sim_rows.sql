-- Симулятор (simulator/, /api/sim) үүсгэсэн мөрүүд — "Анхны байдалд" товч зөвхөн эдгээрийг устгана
CREATE TABLE sim_rows (
  tbl TEXT NOT NULL CHECK (tbl IN ('payments', 'requests', 'chat_messages', 'poll_votes')),
  row_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  PRIMARY KEY (tbl, row_id)
);
