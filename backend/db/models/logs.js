/**
 * Logs - серверийн лог (logs хүснэгт, migrations/0022_logs.sql, 0023_admin_super_id.sql)
 * logs.admin_id — мөрийг үүсгэсэн ажилтан. Супер админ өөрийн болон өөрт харьяалагдах (admins.super_id) ажилтнуудын логийг,
 *   мөн оршин суугчийн үйлдлийг (хүсэлт, төлбөр, санал — log.info({ as: 'resident', by: users.id })) харна.
 *   Нэргүй хүсэлтэд by бичихгүй, саналд сонголтыг нь бичихгүй — хэн гэдэг, юу сонгосон нь логоос мэдэгдэхгүй
 *
 * save(items) - logger.drain()-ийн { adminId, line }-уудыг нэг batch-аар бичнэ (worker.js → saveLogs).
 *   adminId байхгүй ч мөр нь ажилтны нэвтрэлт бол (as = 'admin', id) тэр ажилтанд хамааруулна
 * scoped(q, superId) - (дотоод) query-г супер админы хүрээгээр шүүнэ: admin_id = superId, түүний ажилтан эсвэл оршин суугчийн үйлдэл
 * list(superId, filters) - шинээс нь 300 мөр, ажилтан / оршин суугчийн нэртэй (admin). filters: { level, module, q } — q нь msg болон data дотроос хайна
 * modules(superId) - хүрээн дэх логийн модулиудын нэрс (шүүлтүүрт)
 * clear(superId) - хүрээн дэх логийг устгаад устгасан тоог буцаана
 */

var db = require('..');

var RESIDENT = "json_extract(l.data, '$.as') = 'resident'";

async function save(items) {
  if (!items.length) return;
  await db.batch(items.map(function (item) {
    var { level, module, msg, ...data } = item.line;
    var adminId = item.adminId || (data.as === 'admin' && data.id) || null;
    return db('logs').insert({
      level: level,
      module: module || null,
      msg: msg || null,
      data: Object.keys(data).length ? JSON.stringify(data) : null,
      admin_id: adminId,
    });
  }));
}

function scoped(q, superId) {
  return q.where(function () {
    this.where('l.admin_id', superId).orWhereIn('l.admin_id', db('admins').select('id').where('super_id', superId))
      .orWhereRaw(RESIDENT);
  });
}

async function list(superId, filters) {
  var q = scoped(db('logs as l'), superId)
    .leftJoin('admins as a', 'a.id', 'l.admin_id')
    .joinRaw("LEFT JOIN users AS u ON u.id = json_extract(l.data, '$.by') AND " + RESIDENT)
    .select('l.id', 'l.level', 'l.module', 'l.msg', 'l.data', 'l.at', db.raw('COALESCE(a.name, u.name) AS admin'))
    .orderBy('l.id', 'desc')
    .limit(300);
  if (filters.level) q.where('l.level', filters.level);
  if (filters.module) q.where('l.module', filters.module);
  if (filters.q) q.where(function () {
    this.where('l.msg', 'like', '%' + filters.q + '%').orWhere('l.data', 'like', '%' + filters.q + '%');
  });
  return q;
}

async function modules(superId) {
  var rows = await scoped(db('logs as l'), superId).distinct('l.module').whereNotNull('l.module').orderBy('l.module');
  return rows.map(function (r) { return r.module; });
}

async function clear(superId) {
  return scoped(db('logs as l'), superId).del();
}

module.exports = { save, list, modules, clear };
