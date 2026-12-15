var { Meetings } = require('../../db/models');
var { currentResident, noUnit } = require('./helpers');
var log = require('../../lib/logger').child({ module: 'user/meeting' });

async function show(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);
  var meetings = await Meetings.upcoming(me.unit.entrance_id);
  log.debug({ id: req.user.id, meetings: meetings.length }, 'Хурал хуудас');
  res.json({ meetings: meetings, meeting: meetings[0] || null });
}

module.exports = { show };
