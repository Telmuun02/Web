var { Notifications } = require('../../db/models');

async function index(req, res) {
  res.json(await Notifications.forAdmin(req.user.id, req.query.limit));
}

async function seen(req, res) {
  await Notifications.markSeen('admins', req.user.id);
  res.status(204).end();
}

module.exports = { index, seen };
