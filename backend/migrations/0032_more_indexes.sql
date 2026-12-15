CREATE INDEX invoices_status_due_index ON invoices (status, due_date);
CREATE INDEX requests_assigned_to_index ON requests (assigned_to);
