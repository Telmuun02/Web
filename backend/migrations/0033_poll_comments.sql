CREATE TABLE poll_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  author_type TEXT NOT NULL CHECK (author_type IN ('user', 'admin')),
  author_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);
CREATE INDEX poll_comments_index ON poll_comments (poll_id, id);

CREATE TRIGGER poll_comments_ai AFTER INSERT ON poll_comments
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('poll_comments', NEW.id, NULL, 'insert');
END;
CREATE TRIGGER poll_comments_ad AFTER DELETE ON poll_comments
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('poll_comments', OLD.id, NULL, 'delete');
END;
