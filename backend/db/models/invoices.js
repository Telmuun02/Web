/**
 * Нэхэмжлэл (invoices): жагсаалт, tab-ын тоо, өртэй тоот, сарын дүн, ensureMonth буюу сар бүрийн нэхэмжлэл үүсгэх.
 */

var db = require('..');
var time = require('../../lib/time');
var { now, monthStart } = require('../sql');
var createModel = require('./base');
var Units = require('./units');

var base = createModel('invoices');

function paidPerInvoice(unitId) {
  var q = db('payments').select('invoice_id').sum({ paid: 'amount' }).groupBy('invoice_id').as('p');
  if (unitId) q.whereIn('invoice_id', db('invoices').select('id').where('unit_id', unitId));
  return q;
}

async function forUnit(unitId) {
  return db('invoices as i')
    .leftJoin(paidPerInvoice(unitId), 'p.invoice_id', 'i.id')
    .select('i.*', db.raw('COALESCE(p.paid, 0) AS paid'))
    .where('i.unit_id', unitId)
    .orderBy('i.period', 'desc');
}

async function monthlySummary(fromPeriod) {
  var q = db('invoices as i')
    .leftJoin(paidPerInvoice(), 'p.invoice_id', 'i.id')
    .select('i.period')
    .sum({ billed: 'i.amount' })
    .select(db.raw('COALESCE(SUM(p.paid), 0) AS collected'))
    .count({ units: 'i.id' })
    .select(db.raw("SUM(i.status = 'paid') AS paid_units"))
    .where('i.period', '>=', fromPeriod)
    .groupBy('i.period')
    .orderBy('i.period');
  var rows = await q;

  return rows.map(function (r) {
    return {
      period: r.period,
      billed: Number(r.billed),
      collected: Number(r.collected),
      units: Number(r.units),
      paid_units: Number(r.paid_units),
    };
  });
}

async function entranceSummary(fromPeriod) {
  var q = db('invoices as i')
    .join('units as u', 'u.id', 'i.unit_id')
    .join('entrances as e', 'e.id', 'u.entrance_id')
    .select('i.period', 'e.number as entrance')
    .count({ units: 'i.id' })
    .select(db.raw("SUM(i.status = 'paid') AS paid_units"))
    .where('i.period', '>=', fromPeriod)
    .groupBy('i.period', 'e.number')
    .orderBy(['i.period', 'e.number']);
  var rows = await q;

  return rows.map(function (r) {
    return { period: r.period, entrance: r.entrance, units: Number(r.units), paid_units: Number(r.paid_units) };
  });
}

async function debtors(limit, search) {
  var q = db('invoices as i')
    .join('units as u', 'u.id', 'i.unit_id')
    .join('entrances as e', 'e.id', 'u.entrance_id')
    .leftJoin(paidPerInvoice(), 'p.invoice_id', 'i.id')
    .select('u.id as unit_id', 'u.code', 'e.number as entrance', 'u.floor', 'u.area_m2', Units.residentName('u.id'))
    .select(db.raw('SUM(i.amount - COALESCE(p.paid, 0)) AS debt'))
    .count({ months: 'i.id' })
    .whereIn('i.status', ['unpaid', 'partial'])
    .where('i.due_date', '<', now())
    .groupBy('u.id', 'u.code', 'e.number', 'u.floor', 'u.area_m2')
    .orderBy([{ column: 'debt', order: 'desc' }, { column: 'u.id' }])
    .limit(limit || 10);
  searchUnit(q, search);
  var rows = await q;

  return rows.map(function (r) {
    return { ...r, debt: Number(r.debt), months: Number(r.months) };
  });
}

async function overdueTotal() {
  var q = db('invoices as i')
    .leftJoin(paidPerInvoice(), 'p.invoice_id', 'i.id')
    .select(db.raw('COALESCE(SUM(i.amount - COALESCE(p.paid, 0)), 0) AS debt'))
    .countDistinct({ units: 'i.unit_id' })
    .whereIn('i.status', ['unpaid', 'partial'])
    .where('i.due_date', '<', now())
    .first();
  var row = await q;

  return { debt: Number(row.debt), units: Number(row.units) };
}

function inScope(q, period, search) {
  q.where(function () {
    this.where('i.period', period).orWhere(function () {
      this.where('i.period', '<', period).whereIn('i.status', ['unpaid', 'partial']);
    });
  });

  return searchUnit(q, search);
}

function searchUnit(q, search) {
  if (!search) return q;
  var like = '%' + search + '%';
  return q.where(function () {
    this.where('u.code', 'like', like).orWhereExists(
      db('users').whereRaw('users.unit_id = u.id').where('users.name', 'like', like)
    );
  });
}

async function counts(period, search) {
  var q = db('invoices as i')
    .join('units as u', 'u.id', 'i.unit_id')
    .select(db.raw('COUNT(*) AS total'))
    .select(db.raw("COALESCE(SUM(i.status = 'unpaid' AND i.due_date >= datetime('now', '+8 hours')), 0) AS unpaid"))
    .select(db.raw("COALESCE(SUM(i.status = 'partial' AND i.due_date >= datetime('now', '+8 hours')), 0) AS partial"))
    .select(db.raw("COALESCE(SUM(i.status = 'paid'), 0) AS paid"))
    .select(db.raw("COALESCE(SUM(i.status <> 'paid' AND i.due_date < datetime('now', '+8 hours')), 0) AS overdue"))
    .first();

  var row = await inScope(q, period, search);

  return {
    all: Number(row.total),
    unpaid: Number(row.unpaid),
    partial: Number(row.partial),
    paid: Number(row.paid),
    overdue: Number(row.overdue),
  };
}

async function list(period, filters) {
  filters = filters || {};

  var q = db('invoices as i')
    .join('units as u', 'u.id', 'i.unit_id')
    .select('i.id', 'i.unit_id', 'u.code as unit_code', 'i.period', 'i.amount', 'i.due_date', 'i.status')
    .select(db.raw('(SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payments.invoice_id = i.id) AS paid'))
    .select(db.raw('(SELECT method FROM payments WHERE payments.invoice_id = i.id ORDER BY id DESC LIMIT 1) AS last_method'))
    .select(db.raw('(SELECT paid_at FROM payments WHERE payments.invoice_id = i.id ORDER BY id DESC LIMIT 1) AS last_paid_at'))
    .select(db.raw('(SELECT name FROM users WHERE users.unit_id = i.unit_id ORDER BY id LIMIT 1) AS resident_name'))
    .select(db.raw("(i.status <> 'paid' AND i.due_date < datetime('now', '+8 hours')) AS overdue"))
    .orderBy([{ column: 'i.period' }, { column: 'u.code' }, { column: 'i.id' }]);

  inScope(q, period, filters.q);

  if (filters.limit) q.limit(filters.limit).offset(filters.offset || 0);

  if (filters.status === 'paid') q.where('i.status', 'paid');
  if (filters.status === 'overdue') q.whereNot('i.status', 'paid').where('i.due_date', '<', now());
  if (filters.status === 'unpaid' || filters.status === 'partial') {
    q.where('i.status', filters.status).where('i.due_date', '>=', now());
  }

  var rows = await q;

  return rows.map(function (r) {
    return {
      id: r.id,
      unit_id: r.unit_id,
      unit_code: r.unit_code,
      resident_name: r.resident_name,
      period: r.period,
      amount: Number(r.amount),
      paid: Number(r.paid),
      due_date: r.due_date,
      status: Number(r.overdue) ? 'overdue' : r.status,
      last_payment: r.last_method ? { method: r.last_method, paid_at: r.last_paid_at } : null,
    };
  });
}

async function monthProgress() {
  var q = db('invoices')
    .where('period', monthStart())
    .select(db.raw("COUNT(*) AS total, COALESCE(SUM(status = 'paid'), 0) AS paid"))
    .first();
  var row = await q;
  return { total: Number(row.total), paid: Number(row.paid) };
}

function thisMonth() {
  return monthStart();
}

async function currentForUnit(unitId) {
  var row = await db('invoices as i')
    .leftJoin(paidPerInvoice(unitId), 'p.invoice_id', 'i.id')
    .select('i.*', db.raw('COALESCE(p.paid, 0) AS paid'))
    .where('i.unit_id', unitId)
    .where('i.period', thisMonth())
    .first();
  if (!row) return row;
  var lines = await db('invoice_lines').select('name', 'amount').where('invoice_id', row.id).orderBy('position');
  return { ...row, paid: Number(row.paid), lines: lines };
}

async function entranceMonth(entranceId) {
  var rows = await db('units as u')
    .leftJoin('invoices as i', function () {
      this.on('i.unit_id', 'u.id').andOn('i.period', thisMonth());
    })
    .select('u.id', 'u.entrance_id', 'u.code', 'u.floor', 'i.status')
    .whereIn('u.entrance_id', [].concat(entranceId))
    .orderBy([{ column: 'u.floor', order: 'desc' }, { column: 'u.code' }]);
  return rows.map(function (r) {
    return { id: r.id, entrance_id: r.entrance_id, code: r.code, floor: r.floor, paid: r.status === 'paid' };
  });
}

async function onTimeCount(unitId) {
  var row = await db('invoices as i')
    .where('i.unit_id', unitId)
    .where('i.status', 'paid')
    .where('i.period', '>=', monthStart(12))
    .whereRaw("(SELECT MAX(p.paid_at) FROM payments p WHERE p.invoice_id = i.id) < date(i.due_date, '+1 day')")
    .count({ n: '*' })
    .first();
  return Number(row.n);
}

async function ensureMonth() {
  var period = time.monthStart(0);
  var prev = time.monthStart(1);
  var [created] = await db.batch([
    db.raw(
      "INSERT OR IGNORE INTO invoices (unit_id, period, amount, due_date) SELECT unit_id, ?, amount, date(due_date, '+1 month') FROM invoices WHERE period = ?",
      [period, prev]
    ),
    db.raw(
      'INSERT INTO invoice_lines (invoice_id, position, name, amount) SELECT n.id, l.position, l.name, l.amount FROM invoice_lines l' +
        ' JOIN invoices o ON o.id = l.invoice_id AND o.period = ?' +
        ' JOIN invoices n ON n.unit_id = o.unit_id AND n.period = ?' +
        ' WHERE NOT EXISTS (SELECT 1 FROM invoice_lines x WHERE x.invoice_id = n.id)',
      [prev, period]
    ),
  ]);
  return created.changes;
}

async function addForUnit(unitId) {
  var period = time.monthStart(0);
  var template = '(SELECT MIN(id) FROM invoices WHERE period = ?)';
  await db.batch([
    db.raw('INSERT OR IGNORE INTO invoices (unit_id, period, amount, due_date) SELECT ?, period, amount, due_date FROM invoices WHERE id = ' + template, [unitId, period]),
    db.raw(
      'INSERT INTO invoice_lines (invoice_id, position, name, amount) SELECT n.id, l.position, l.name, l.amount FROM invoice_lines l' +
        ' JOIN invoices n ON n.unit_id = ? AND n.period = ?' +
        ' WHERE l.invoice_id = ' + template + ' AND NOT EXISTS (SELECT 1 FROM invoice_lines x WHERE x.invoice_id = n.id)',
      [unitId, period, period]
    ),
  ]);
}

module.exports = {
  ...base,
  ensureMonth,
  addForUnit,
  entranceSummary,
  onTimeCount,
  forUnit,
  monthlySummary,
  debtors,
  overdueTotal,
  list,
  counts,
  monthProgress,
  currentForUnit,
  entranceMonth,
};
