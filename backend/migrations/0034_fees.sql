CREATE TABLE fees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0)
);

INSERT INTO fees (position, name, amount)
SELECT position, name, amount FROM invoice_lines
WHERE invoice_id = (SELECT MIN(id) FROM invoices WHERE period = (SELECT MAX(period) FROM invoices))
ORDER BY position;
