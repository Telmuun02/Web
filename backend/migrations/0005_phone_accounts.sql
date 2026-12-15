CREATE TABLE phone_verifications (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  session_id TEXT NOT NULL,
  code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'used', 'expired')),
  expires_at TEXT NOT NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);
CREATE INDEX phone_verifications_phone_index ON phone_verifications (phone, created_at);

UPDATE users SET phone = replace(replace(replace(replace(phone, ' ', ''), '-', ''), '+', ''), '(', '') WHERE phone IS NOT NULL;
UPDATE users SET phone = substr(phone, 4) WHERE phone LIKE '976________';

UPDATE chat_messages SET room = 'soh:' || (SELECT unit_id FROM users WHERE users.id = CAST(substr(chat_messages.room, 5) AS INTEGER))
  WHERE room LIKE 'soh:%' AND (SELECT unit_id FROM users WHERE users.id = CAST(substr(chat_messages.room, 5) AS INTEGER)) IS NOT NULL;
DELETE FROM chat_messages WHERE room LIKE 'soh:%' AND (SELECT unit_id FROM users WHERE users.id = CAST(substr(room, 5) AS INTEGER)) IS NULL;
DELETE FROM chat_reads WHERE room LIKE 'soh:%';

DELETE FROM users WHERE phone IS NULL OR unit_id IS NULL;
UPDATE users SET name = (SELECT code FROM units WHERE units.id = users.unit_id) || ' тоот', email = NULL;
