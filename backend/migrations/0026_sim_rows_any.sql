-- sim_rows-ийн хүснэгтийн CHECK-ийг авна (шинэ төрөл нэмэх бүрд migration бичихгүй) — зөвшөөрөгдөх нэрсийг db/models/sim.js-ийн TABLES шалгана.
-- Энэ удаа 'polls' нэмэгдэнэ (simulator-ийн /dev/poll-sim үүсгэсэн санал хураалтууд)
CREATE TABLE sim_rows_new (
  tbl TEXT NOT NULL,
  row_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  PRIMARY KEY (tbl, row_id)
);
INSERT INTO sim_rows_new SELECT * FROM sim_rows;
DROP TABLE sim_rows;
ALTER TABLE sim_rows_new RENAME TO sim_rows;
