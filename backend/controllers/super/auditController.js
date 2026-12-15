var { Admins } = require('../../db/models');
var { describe } = require('../admin/activityController');

async function index(req, res) {
  var ids = (await Admins.team(req.user.id)).map(function (a) { return a.id; });
  var wanted = Number(req.query.admin);
  var scope = wanted ? ids.filter(function (id) { return id === wanted; }) : ids;

  var rows = await Admins.recentActions(100, scope);
  res.json(rows.map(function (r) { return { ...describe(r), type: r.type }; }));
}

module.exports = { index };
