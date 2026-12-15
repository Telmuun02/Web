var { Invoices, Requests, Expenses, PublishedReports } = require('../../db/models');
var time = require('../../lib/time');
var { forget } = require('../../lib/cache');
var log = require('../../lib/logger').child({ module: 'admin/reports' });

async function show(req, res) {
  var count = Math.min(Math.max(parseInt(req.query.months, 10) || 6, 1), 24);
  var from = time.monthStart(count - 1);

  var [months, overdue, categories, avgHours, entrances, expenses, reserve, published] = await Promise.all([
    Invoices.monthlySummary(from),
    Invoices.overdueTotal(),
    Requests.countByCategory(from),
    Requests.avgResolveHours(from),
    Invoices.entranceSummary(from),
    Expenses.byCategory(from),
    Expenses.reserve(),
    PublishedReports.list(),
  ]);

  var billed = months.reduce(function (sum, m) { return sum + m.billed; }, 0);
  var collected = months.reduce(function (sum, m) { return sum + m.collected; }, 0);

  res.json({
    months: months,
    totals: { billed: billed, collected: collected, percent: billed ? Math.round((collected / billed) * 100) : 0 },
    overdue: overdue,
    categories: categories,
    avg_resolve_hours: avgHours,
    entrances: entrances,
    expenses: expenses,
    reserve: reserve,
    published: published,
  });
}

function chairmanPeriod(req, res) {
  var period = req.params.period;
  if (!/^\d{4}-\d{2}-01$/.test(period) || period > time.monthStart(0)) {
    res.status(400).json({ error: 'Сар буруу байна' });
    return null;
  }
  if (req.admin.position !== 'chairman') {
    res.status(403).json({ error: 'Шилэн дансанд зөвхөн СӨХ-ийн дарга нийтэлнэ' });
    return null;
  }
  return period;
}

async function publish(req, res) {
  var period = chairmanPeriod(req, res);
  if (!period) return;
  await PublishedReports.publish(period, req.user.id);
  await forget('/resident/transparency');
  log.info({ by: req.user.id, period: period }, 'Шилэн дансанд нийтэллээ');
  res.json(await PublishedReports.find(period));
}

async function unpublish(req, res) {
  var period = chairmanPeriod(req, res);
  if (!period) return;
  await PublishedReports.unpublish(period);
  await forget('/resident/transparency');
  log.info({ by: req.user.id, period: period }, 'Шилэн данснаас буцаалаа');
  res.status(204).end();
}

module.exports = { show, publish, unpublish };
