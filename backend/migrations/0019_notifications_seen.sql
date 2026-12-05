-- Мэдэгдлийн хонхыг хамгийн сүүлд нээсэн цаг — түүнээс хойшхи мэдэгдэл "уншаагүй" (мэдэгдлийг тусад нь хадгалахгүй, db/models/notifications.js)

ALTER TABLE users ADD COLUMN seen_at TEXT;
ALTER TABLE admins ADD COLUMN seen_at TEXT;
