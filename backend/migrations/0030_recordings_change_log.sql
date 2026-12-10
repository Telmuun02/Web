-- Хурлын бичлэг бэлэн болох / устахад change_log-д тэмдэглэнэ — бичлэгийн жагсаалт (RecordingList)
-- 20 сек тутам API асуухын оронд realtime-аар шинэчлэгдэнэ. Нийтэд (unit_id NULL)
CREATE TRIGGER recordings_ready AFTER UPDATE OF status ON recordings WHEN NEW.status = 'ready'
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('recordings', NEW.id, NULL, 'update');
END;
CREATE TRIGGER recordings_ad AFTER DELETE ON recordings
BEGIN
  INSERT INTO change_log (tbl, row_id, unit_id, op) VALUES ('recordings', OLD.id, NULL, 'delete');
END;
