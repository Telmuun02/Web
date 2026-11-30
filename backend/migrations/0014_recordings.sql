-- Хурлын бичлэг: файл нь R2-д (file_key), энд зөвхөн мэдээлэл. status: 'recording' (бичиж байна) | 'ready'

CREATE TABLE recordings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  admin_id INTEGER REFERENCES admins (id) ON DELETE SET NULL,
  file_key TEXT NOT NULL,
  upload_id TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  duration INTEGER,
  status TEXT NOT NULL DEFAULT 'recording',
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);
