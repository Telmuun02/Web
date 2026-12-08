-- Серверийн лог (lib/logger.js-ийн info, warn, error...) — супер админы "Лог" хуудсанд харагдана (/super/logs)
-- Хүсэлт бүрийн дараа worker.js → saveLogs() бичнэ. data — мөрийн бусад талбар (JSON: id, ip, url...)
-- Сүүлийн 5000 мөрөөс илүүг өөрөө устгана; супер админ "Цэвэрлэх" товчоор бүгдийг устгаж болно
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
