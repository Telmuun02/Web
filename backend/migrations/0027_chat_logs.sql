-- Чатботын яриа — асуулт, хариулт хос бүр нэг мөр (controllers/admin/chatController, controllers/user/chatController)
-- role: 'admin' (user_id = admins.id) | 'resident' (user_id = users.id)
-- tools — ботын дуудсан функцүүд [{ name, input }] JSON (record_payment г.м. өөрчлөлтийг хэн, юу хийлгэснийг харах), байхгүй бол NULL
CREATE TABLE chat_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'resident')),
  user_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tools TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE INDEX chat_logs_user ON chat_logs (role, user_id, id);
