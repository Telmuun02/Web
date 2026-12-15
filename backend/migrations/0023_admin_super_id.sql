ALTER TABLE admins ADD COLUMN super_id INTEGER REFERENCES admins (id) ON DELETE SET NULL;
ALTER TABLE logs ADD COLUMN admin_id INTEGER REFERENCES admins (id) ON DELETE SET NULL;
CREATE INDEX logs_admin_id_index ON logs (admin_id);
