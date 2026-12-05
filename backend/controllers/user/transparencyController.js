/**
 * Шилэн данс - /api/resident/transparency
 * Хуудас: resident Transparency (/transparency)
 *
 * show - СӨХ-ийн даргын нийтэлсэн сарууд, сонгосон сарын (анхдагч нь сүүлд нийтэлсэн) нэхэмжилсэн ба цугласан дүн,
 *   зарлага бүр, орц бүрийн төлөлт, одоогийн нөөц сан. Нийтлээгүй сарыг өгөхгүй
 *   GET /api/resident/transparency?period=YYYY-MM-01
 *   → { months, published, summary: { billed, collected, units, paid_units }, entrances, expenses, reserve }
 */

var { PublishedReports, Invoices, Expenses } = require('../../db/models');

async function show(req, res, next) {
  try {
    var months = await PublishedReports.list();
    var published = months.find(function (m) { return m.period === req.query.period; }) || months[0];
    if (!published) return res.json({ months: [], published: null });

    var period = published.period;
    var [summary, entrances, expenses, reserve] = await Promise.all([
      Invoices.monthlySummary(period),
      Invoices.entranceSummary(period),
      Expenses.forPeriod(period),
      Expenses.reserve(),
    ]);

    res.json({
      months: months,
      published: published,
      summary: summary.find(function (s) { return s.period === period; }) || { billed: 0, collected: 0, units: 0, paid_units: 0 },
      entrances: entrances.filter(function (e) { return e.period === period; }),
      expenses: expenses,
      reserve: reserve.balance,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { show };
