/**
 * Тайлан - /api/admin/reports
 * Хуудас: admin Reports (/admin/reports)
 *
 * show - сар бүрийн орлого, зарлага ангиллаар, нөөц сан, хэтэрсэн өр, хүсэлт ангиллаар, шийдэх дундаж хугацаа, орц бүрийн төлөлт,
 *   шилэн дансанд нийтэлсэн сарууд (published)
 *   GET /api/admin/reports?months=6
 * publish / unpublish - сарыг оршин суугчийн шилэн дансанд нийтлэх / буцаах (зөвхөн СӨХ-ийн дарга, энэ сар хүртэл)
 *   PUT / DELETE /api/admin/reports/:period/publish
 *
 * chairmanPeriod(req, res) - (дотоод) дарга мөн, сар зөв бол period, үгүй бол алдааны хариу өгөөд null
 *
 * (огноо: lib/time.js — Монголын цагаар)
 */

var { Invoices, Requests, Expenses, PublishedReports, Admins } = require('../../db/models');
var time = require('../../lib/time');
var log = require('../../lib/logger').child({ module: 'admin/reports' });

async function show(req, res, next) {
  try {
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
  } catch (err) {
    next(err);
  }
}

async function chairmanPeriod(req, res) {
  var period = req.params.period;
  if (!/^\d{4}-\d{2}-01$/.test(period) || period > time.monthStart(0)) {
    res.status(400).json({ error: 'Сар буруу байна' });
    return null;
  }
  var admin = await Admins.find(req.user.id);
  if (!admin || admin.position !== 'chairman') {
    res.status(403).json({ error: 'Шилэн дансанд зөвхөн СӨХ-ийн дарга нийтэлнэ' });
    return null;
  }
  return period;
}

async function publish(req, res, next) {
  try {
    var period = await chairmanPeriod(req, res);
    if (!period) return;
    await PublishedReports.publish(period, req.user.id);
    log.info({ by: req.user.id, period: period }, 'Шилэн дансанд нийтэллээ');
    res.json(await PublishedReports.find(period));
  } catch (err) {
    next(err);
  }
}

async function unpublish(req, res, next) {
  try {
    var period = await chairmanPeriod(req, res);
    if (!period) return;
    await PublishedReports.unpublish(period);
    log.info({ by: req.user.id, period: period }, 'Шилэн данснаас буцаалаа');
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { show, publish, unpublish };
