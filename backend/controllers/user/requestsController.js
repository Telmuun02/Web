var { Requests } = require('../../db/models');
var actions = require('../../services/actions');
var { currentResident, noUnit } = require('./helpers');
var log = require('../../lib/logger').child({ module: 'user/requests' });

async function index(req, res) {
  var rows = await Requests.forUser(req.user.id, 50);
  log.debug({ id: req.user.id, count: rows.length }, 'Миний хүсэлтүүд');
  res.json(rows);
}

async function store(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);
  res.status(201).json(await actions.createRequest(me, req.body));
}

module.exports = { index, store };
