var { Invoices } = require('../../db/models');
var actions = require('../../services/actions');
var time = require('../../lib/time');

var statuses = ['unpaid', 'partial', 'paid', 'overdue'];

function periodFrom(req) {
  var p = String(req.query.period || '');
  if (/^\d{4}-\d{2}-01$/.test(p)) return p;

  return time.monthStart(0);
}

async function index(req, res) {
  var status = statuses.includes(req.query.status) ? req.query.status : null;
  var q = String(req.query.q || '').trim();

  var limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100);
  var offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

  var rows = await Invoices.list(periodFrom(req), { status: status, q: q, limit: limit + 1, offset: offset });
  var hasMore = rows.length > limit;

  res.json({
    rows: rows.slice(0, limit),
    has_more: hasMore,
    next_offset: hasMore ? offset + limit : null,
  });
}

async function counts(req, res) {
  var q = String(req.query.q || '').trim();

  res.json(await Invoices.counts(periodFrom(req), q));
}

async function pay(req, res) {
  res.status(201).json(await actions.recordPayment(req.user.id, req.params.id, req.body));
}

module.exports = { index, counts, pay };
