ALTER TABLE invoices ADD COLUMN qpay_invoice_id TEXT;
ALTER TABLE payments ADD COLUMN qpay_payment_id TEXT;
CREATE UNIQUE INDEX payments_qpay_payment_id_unique ON payments (qpay_payment_id);
