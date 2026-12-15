var { Admins } = require('../../db/models');
var { methodNames, money } = require('../../lib/labels');

function describe(r) {
  var what;
  if (r.type === 'payment') what = r.code + ' тоотод ' + money(r.amount) + ' бүртгэв · ' + methodNames[r.method];
  else if (r.type === 'announcement') what = '«' + r.title + '» зарлал нийтлэв';
  else what = '«' + r.title + '» санал хураалт үүсгэв';
  return { id: r.type + '-' + r.id, who: r.name, what: what, at: r.at };
}

async function show(req, res) {
  var [counts, recent] = await Promise.all([
    Admins.monthCounts(req.user.id),
    Admins.recentActions(6, req.user.id),
  ]);
  res.json({ counts: counts, recent: recent.map(describe) });
}

module.exports = { show, describe };
