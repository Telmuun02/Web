-- Шилэн данс: СӨХ-ийн даргын оршин суугчдад нийтэлсэн сарууд. Оршин суугч зөвхөн эдгээр сарын орлого, зарлагыг харна.
-- Realtime: нийтлэх/буцаахад change_log-д бичнэ (lib/realtime/changes.js — нийтийн хүснэгт)

CREATE TABLE published_reports (
  period TEXT PRIMARY KEY,
  published_by INTEGER REFERENCES admins (id) ON DELETE SET NULL,
  published_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE TRIGGER published_reports_ai AFTER INSERT ON published_reports
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('published_reports', NULL, NULL, 'insert');
END;
CREATE TRIGGER published_reports_ad AFTER DELETE ON published_reports
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('published_reports', NULL, NULL, 'delete');
END;
