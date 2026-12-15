ALTER TABLE admins ADD COLUMN level TEXT NOT NULL DEFAULT 'admin' CHECK (level IN ('admin', 'super'));
