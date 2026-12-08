-- Ажилтны түвшин: 'admin' — энгийн ажилтан, 'super' — бусад ажилтныг хянана (/super хуудас, /api/super)
-- Супер болгохдоо зөвхөн DB дээр гараар: UPDATE admins SET level = 'super' WHERE email = '...'
ALTER TABLE admins ADD COLUMN level TEXT NOT NULL DEFAULT 'admin' CHECK (level IN ('admin', 'super'));
