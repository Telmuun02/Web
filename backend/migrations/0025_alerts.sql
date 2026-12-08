-- Байрны анхааруулга (лифт, камер, дулаан) — админы самбарын "Анхааруулга". Мэдрэгч холбогдоогүй тул одоохондоо simulator нэмнэ.
-- resolved_at NULL = идэвхтэй; "Хүлээж авлаа" дарахад тэмдэглэнэ. Өөрчлөлт бүр change_log-оор realtime-д очно.
CREATE TABLE alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('lift', 'cam', 'heat')),
  title TEXT NOT NULL,
  note TEXT,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES admins (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE TRIGGER alerts_ai AFTER INSERT ON alerts
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('alerts', NEW.id, NULL, 'insert');
END;
CREATE TRIGGER alerts_au AFTER UPDATE ON alerts
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('alerts', NEW.id, NULL, 'update');
END;
CREATE TRIGGER alerts_ad AFTER DELETE ON alerts
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('alerts', OLD.id, NULL, 'delete');
END;

-- sim_rows-ийн CHECK-д 'alerts' нэмнэ (SQLite CHECK-ийг өөрчилж чадахгүй тул шинээр үүсгэж хуулна)
CREATE TABLE sim_rows_new (
  tbl TEXT NOT NULL CHECK (tbl IN ('payments', 'requests', 'chat_messages', 'poll_votes', 'alerts')),
  row_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  PRIMARY KEY (tbl, row_id)
);
INSERT INTO sim_rows_new SELECT * FROM sim_rows;
DROP TABLE sim_rows;
ALTER TABLE sim_rows_new RENAME TO sim_rows;
