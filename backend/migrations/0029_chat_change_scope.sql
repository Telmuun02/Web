-- СӨХ-тэй хувийн чатын (room 'soh:<тоотын id>') өөрчлөлтийг change_log-д тэр тоотоор тэмдэглэнэ —
-- realtime (lib/realtime/changes.js) зөвхөн тэр тоот болон ажилтнуудад илгээнэ (өмнө нь бүх айл дахин татдаг байсан).
-- Орцны группийн мессеж (room 'entrance:<id>') unit_id NULL хэвээр — нийтэд.
DROP TRIGGER chat_messages_ai;
DROP TRIGGER chat_messages_au;
CREATE TRIGGER chat_messages_ai AFTER INSERT ON chat_messages
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op)
  VALUES ('chat_messages', NEW.id, CASE WHEN NEW.room LIKE 'soh:%' THEN CAST(substr(NEW.room, 5) AS INTEGER) END, 'insert');
END;
CREATE TRIGGER chat_messages_au AFTER UPDATE ON chat_messages
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op)
  VALUES ('chat_messages', NEW.id, CASE WHEN NEW.room LIKE 'soh:%' THEN CAST(substr(NEW.room, 5) AS INTEGER) END, 'update');
END;
