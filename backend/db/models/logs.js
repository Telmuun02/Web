/**
 * Серверийн лог (logs): хадгалах, шүүж унших, цэвэрлэх.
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
