var { Admins } = require('../../db/models');
var { describe } = require('../admin/activityController');

async function show(req, res) {
  var admins = await Admins.team(req.user.id);
  var active = admins.filter(function (a) { return a.active; });

  var [recent, counts] = await Promise.all([
    Admins.recentActions(10, admins.map(function (a) { return a.id; })),
    Admins.monthCounts(active.map(function (a) { return a.id; })),
  ]);
  var team = active.map(function (a) {
    var c = counts[a.id];
    return { id: a.id, name: a.name, position: a.position, month: c.payments + c.announcements + c.polls };
  });

  res.json({
    counts: { total: admins.length, active: active.length, blocked: admins.length - active.length },
    team: team.sort(function (a, b) { return b.month - a.month; }),
    recent: recent.map(describe),
  });
}

module.exports = { show };
