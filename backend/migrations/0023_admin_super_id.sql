-- Олон супер админ: ажилтан бүр аль супер админд харьяалагдахыг admins.super_id заана (супер админд өөрт нь NULL)
-- logs.admin_id — тухайн мөрийг үүсгэсэн ажилтан (lib/logger.js хүсэлтийн нэвтэрсэн ажилтнаас авна, бусад үед NULL).
-- Супер админ өөрийн болон super_id = өөрийнх ажилтнуудын логийг л харна, цэвэрлэнэ: logs.admin_id → admins.super_id
ALTER TABLE admins ADD COLUMN super_id INTEGER REFERENCES admins (id) ON DELETE SET NULL;
ALTER TABLE logs ADD COLUMN admin_id INTEGER REFERENCES admins (id) ON DELETE SET NULL;
CREATE INDEX logs_admin_id_index ON logs (admin_id);
