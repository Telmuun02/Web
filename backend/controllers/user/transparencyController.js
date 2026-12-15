var { PublishedReports, Invoices, Expenses } = require('../../db/models');
var { cached } = require('../../lib/cache');

async function show(req, res) {
  await cached(req, res, 600, async function () {
    var months = await PublishedReports.list();
    var published = months.find(function (m) { return m.period === req.query.period; }) || months[0];
    if (!published) return { months: [], published: null };

    var period = published.period;
    var [summary, entrances, expenses, reserve] = await Promise.all([
      Invoices.monthlySummary(period),
      Invoices.entranceSummary(period),
      Expenses.forPeriod(period),
      Expenses.reserve(),
    ]);

    return {
      months: months,
      published: published,
      summary: summary.find(function (s) { return s.period === period; }) || { billed: 0, collected: 0, units: 0, paid_units: 0 },
      entrances: entrances.filter(function (e) { return e.period === period; }),
      expenses: expenses,
      reserve: reserve.balance,
    };
  });
}

module.exports = { show };
