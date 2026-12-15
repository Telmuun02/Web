var { Notifications } = require('../../db/models');
var { currentResident, noUnit } = require('./helpers');

async function index(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);
  res.json(await Notifications.forResident(me.user.id, me.unit, req.query.limit));
}

async function seen(req, res) {
  await Notifications.markSeen('users', req.user.id);
  res.status(204).end();
}

module.exports = { index, seen };
