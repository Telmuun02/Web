-- Push мэдэгдэл (утасны апп): төхөөрөмжийн Expo token хэрэглэгчтэйгээ, push_cursor — change_log-ийн аль мөр хүртэл илгээсэн (lib/push.js)
CREATE TABLE push_tokens (
  token TEXT PRIMARY KEY,
  user_type TEXT NOT NULL CHECK (user_type IN ('user', 'admin')),
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);
CREATE INDEX push_tokens_user_index ON push_tokens (user_type, user_id);

CREATE TABLE push_cursor (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_id INTEGER NOT NULL
);
INSERT INTO push_cursor (id, last_id) SELECT 1, COALESCE(MAX(id), 0) FROM change_log;
