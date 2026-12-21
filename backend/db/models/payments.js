/**
 * Төлбөр (payments): бүртгэх (нэхэмжлэлийн төлөв, од нэмэх), цуцлах, өдөр, сарын дүн, түүх.
 */

var db = require('..');
var { now, today, monthStart } = require('../sql');
var createModel = require('./base');
var Units = require('./units');

var base = createModel('payments');

var STARS_PER_MONTH = 5;

async function forInvoice(invoiceId) {
  return db('payments').where({ invoice_id: invoiceId }).orderBy('paid_at');
}

async function record(invoiceId, data) {
  var invoice = await db('invoices').where({ id: invoiceId }).first();
  if (!invoice) return null;

  var paid = db('payments').where({ invoice_id: invoiceId }).sum('amount');
  var status = db.raw(
    "CASE WHEN COALESCE(?, 0) >= amount THEN 'paid' WHEN COALESCE(?, 0) > 0 THEN 'partial' ELSE 'unpaid' END",
    [paid, paid]
  );

  var queries = [
    db('payments').insert({ ...data, invoice_id: invoiceId }).returning('*'),
    db('invoices').where({ id: invoiceId }).update({ status: status, updated_at: now() }),
  ];
  if (invoice.status !== 'paid') {
    queries.push(
      db('units')
        .where('id', invoice.unit_id)
        .whereExists(db('invoices').where({ id: invoiceId, status: 'paid' }))
        .update({ stars: db.raw('stars + ?', [STARS_PER_MONTH]) })
    );
  }

  var [inserted] = await db.batch(queries);
  return inserted.rows[0];
}

async function cancel(id) {
  var payment = await db('payments').where({ id: id }).first();
  if (!payment) return null;
  var invoice = await db('invoices').where({ id: payment.invoice_id }).first();

  var paid = db('payments').where({ invoice_id: invoice.id }).sum('amount');
  var status = db.raw(
    "CASE WHEN COALESCE(?, 0) >= amount THEN 'paid' WHEN COALESCE(?, 0) > 0 THEN 'partial' ELSE 'unpaid' END",
    [paid, paid]
  );

  var queries = [
    db('payments').where({ id: id }).del(),
    db('invoices').where({ id: invoice.id }).update({ status: status, updated_at: now() }),
  ];
  if (invoice.status === 'paid') {
    queries.push(
      db('units')
        .where('id', invoice.unit_id)
        .whereNotExists(db('invoices').where({ id: invoice.id, status: 'paid' }))
        .update({ stars: db.raw('MAX(stars - ?, 0)', [STARS_PER_MONTH]) })
    );
  }

  await db.batch(queries);
  return payment;
}

async function totalSince(from) {
  var q = db('payments as p')
    .join('invoices as i', 'i.id', 'p.invoice_id')
    .where('p.paid_at', '>=', from)
    .select(db.raw('COALESCE(SUM(p.amount), 0) AS amount, COUNT(*) AS count'))
    .first();
  var row = await q;
  return { amount: Number(row.amount), count: Number(row.count) };
}

async function todayTotal() {
  return totalSince(today());
}

async function monthTotal() {
  return totalSince(monthStart());
}

async function recent(limit) {
  var q = db('payments as p')
    .join('invoices as i', 'i.id', 'p.invoice_id')
    .join('units as u', 'u.id', 'i.unit_id')
    .select('p.id', 'u.code', 'p.amount', 'p.method', 'p.paid_at', Units.residentName('u.id'))
    .orderBy('p.paid_at', 'desc')
    .limit(limit);
  return q;
}

async function forUnit(unitId, limit) {
  return db('payments as p')
    .join('invoices as i', 'i.id', 'p.invoice_id')
    .select('p.id', 'i.period', 'p.amount', 'p.method', 'p.paid_at')
    .where('i.unit_id', unitId)
    .orderBy([{ column: 'p.paid_at', order: 'desc' }, { column: 'p.id', order: 'desc' }])
    .limit(limit || 12);
}

async function recordedBy(adminId, limit) {
  var [todayRow, recent] = await Promise.all([
    db('payments').where('recorded_by', adminId).where('paid_at', '>=', today()).count({ n: '*' }).first(),
    db('payments as p')
      .join('invoices as i', 'i.id', 'p.invoice_id')
      .join('units as u', 'u.id', 'i.unit_id')
      .select('p.id', 'u.code', 'p.amount', 'p.method', 'p.paid_at')
      .where('p.recorded_by', adminId)
      .orderBy('p.paid_at', 'desc')
      .limit(limit || 5),
  ]);
  return { today: Number(todayRow.n), recent: recent };
}

module.exports = { ...base, forInvoice, record, cancel, todayTotal, monthTotal, recent, forUnit, recordedBy };
