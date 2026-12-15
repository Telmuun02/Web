var { Logs } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'super' });

async function index(req, res) {
  var [rows, modules] = await Promise.all([
    Logs.list(req.user.id, { level: req.query.level, module: req.query.module, q: req.query.q }),
    Logs.modules(req.user.id),
  ]);
  res.json({ rows: rows, modules: modules });
}

async function clear(req, res) {
  var deleted = await Logs.clear(req.user.id);
  log.warn({ by: req.user.id, deleted: deleted }, 'Логийг цэвэрлэв');
  res.json({ deleted: deleted });
}

module.exports = { index, clear };
