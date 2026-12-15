CREATE TABLE logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL,
  module TEXT,
  msg TEXT,
  data TEXT,
  at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE TRIGGER logs_prune AFTER INSERT ON logs
BEGIN
  DELETE FROM logs WHERE id <= NEW.id - 5000;
END;
