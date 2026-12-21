var { Invoices, Payments, Requests, Polls, Units, Entrances, Alerts } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'dashboard' });
var time = require('../../lib/time');
var { methodNames } = require('../../lib/labels');

async function month() {
  var [row] = await Invoices.monthlySummary(time.monthStart(0));
  row = row || { units: 0, paid_units: 0, collected: 0, billed: 0 };
  return { paidUnits: row.paid_units, units: row.units, collected: row.collected, billed: row.billed };
}

async function building() {
  var entrances = await Entrances.list();
  var units = await Invoices.entranceMonth(entrances.map(function (e) { return e.id; }));
  return entrances.map(function (e) {
    return {
      number: e.number,
      perFloor: e.units_per_floor || 4,
      units: units.filter(function (u) { return u.entrance_id === e.id; }).map(function (u) { return { code: u.code, paid: u.paid }; }),
    };
  });
}

async function payments() {
  var rows = await Payments.recent(6);
  return rows.map(function (p) {
    return {
      id: p.id,
      unit: p.code,
      name: p.name || '—',
      amount: p.amount,
      via: methodNames[p.method],
      paidAt: p.paid_at,
    };
  });
}

async function requests() {
  var rows = await Requests.list({ stage: 'open', limit: 8 });
  return rows
    .map(function (r) {
      return {
        id: r.id,
        unit: r.unit_code || '—',
        title: r.title,
        category: r.category,
        seen: r.stage !== 'new',
        who: r.assigned_name || null,
        createdAt: r.created_at,
      };
    })
    .sort(function (a, b) { return Number(a.seen) - Number(b.seen); })
    .slice(0, 5);
}

async function poll() {
  var [active, units] = await Promise.all([Polls.active(), Units.occupancy()]);
  if (!active[0]) return null;

  var stats = await Polls.voteStats(active[0].id);
  return {
    id: active[0].id,
    title: active[0].title,
    voted: stats.votes,
    units: units.total,
    threshold: active[0].threshold_percent,
    endsAt: active[0].ends_at,
  };
}

async function show(req, res) {
  var [today, monthIncome, monthStats, openRequests, buildingList, paymentList, requestList, pollStats, debtors, alerts] =
    await Promise.all([
      Payments.todayTotal(),
      Payments.monthTotal(),
      month(),
      Requests.openCount(),
      building(),
      payments(),
      requests(),
      poll(),
      Invoices.debtors(5),
      Alerts.active(),
    ]);

  res.json({
    today: today,
    monthIncome: monthIncome,
    month: monthStats,
    openRequests: openRequests,
    building: buildingList,
    payments: paymentList,
    requests: requestList,
    poll: pollStats,
    debtors: debtors,
    alerts: alerts,
  });
}

async function topDebtors(req, res) {
  var q = String(req.query.q || '').trim();
  res.json(await Invoices.debtors(Number(req.query.limit) || 6, q));
}

async function resolveAlert(req, res) {
  var alert = await Alerts.resolve(Number(req.params.id), req.user.id);
  if (!alert) return res.status(404).json({ error: 'Анхааруулга олдсонгүй' });
  log.info({ by: req.user.id, alert: alert.id, kind: alert.kind }, 'Анхааруулгыг хүлээж авлаа');
  res.json(alert);
}

module.exports = { show, topDebtors, resolveAlert };
