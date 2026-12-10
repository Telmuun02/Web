/**
 * Супер админ: серверийн лог - /api/super/logs
 * Хуудас: super Logs (/super/logs)
 *
 * Супер админ зөвхөн өөрийн болон өөрт харьяалагдах ажилтнуудын (admins.super_id) логийг, мөн оршин суугчийн үйлдлийг
 * (хүсэлт, төлбөр, санал) харна, цэвэрлэнэ
 *
 * index - шинээс нь 300 мөр ба модулиудын нэрс. level, module, q (msg/data дотроос хайх)-аар шүүнэ
 *   GET /api/super/logs?level=warn&module=auth&q=...
 * clear - хүрээн дэх бүх логийг устгана. Хэн цэвэрлэснийг дараа нь шинэ мөрөөр бичнэ
 *   DELETE /api/super/logs
 */

var { Logs } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'super' });

async function index(req, res, next) {
  try {
    var [rows, modules] = await Promise.all([
      Logs.list(req.user.id, { level: req.query.level, module: req.query.module, q: req.query.q }),
      Logs.modules(req.user.id),
    ]);
    res.json({ rows: rows, modules: modules });
  } catch (err) {
    next(err);
  }
}

async function clear(req, res, next) {
  try {
    var deleted = await Logs.clear(req.user.id);
    log.warn({ by: req.user.id, deleted: deleted }, 'Логийг цэвэрлэв');
    res.json({ deleted: deleted });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, clear };
