/**
 * Admins - СӨХ-ийн ажилтан (admins хүснэгт)
 * users-ээс тусдаа хүснэгт, өөрийн нэвтрэх мэдээлэлтэй.
 * Оршин суугчидтай орцоор дамжиж холбогдоно: entrances.manager_id → admins.id
 * password_hash-ийг энгийн query-д буцаахгүй (publicColumns)
 *
 * base: all, find, where, create, update, remove
 * findForLogin(email) - имэйлээр (том жижиг үсэг ялгахгүй), password_hash-тай нь (нэвтрэхэд)
 * findWithPassword(id) - id-аар, password_hash-тай нь (мэдээлэл солихын өмнө шалгахад)
 * list() - идэвхтэй энгийн ажилтнууд (супер админгүй), нэрээр эрэмбэлсэн
 * team(superId) - супер админд харьяалагдах бүх ажилтан (хаагдсан нь ч), нэрээр
 * byAdmin(q, column, adminId) - (дотоод) adminId өгсөн бол query-г тэр ажилтнаар шүүнэ; массив бол тэдгээрээр (whereIn)
 * recentActions(limit, adminId) - сүүлийн үйлдлүүд: бүртгэсэн төлбөр, нийтэлсэн зарлал, үүсгэсэн санал хураалт, шинээс нь (adminId өгвөл зөвхөн тэр ажилтных)
 * monthCounts(adminId) - ажилтны энэ сард бүртгэсэн төлбөр, нийтэлсэн зарлал, үүсгэсэн санал хураалтын тоо { payments, announcements, polls }.
 *   Массив өгвөл { [id]: {...} } — бүх ажилтныг 3 query-гээр (ажилтан бүрт 3 биш)
 */

var db = require('..');
var { monthStart } = require('../sql');
var createModel = require('./base');

var publicColumns = ['id', 'name', 'phone', 'email', 'position', 'level', 'super_id', 'hired_at', 'active', 'created_at', 'updated_at'];

var base = createModel('admins', { columns: publicColumns });

async function findForLogin(email) {
  return db('admins').whereRaw('LOWER(email) = ?', [String(email).toLowerCase()]).first();
}

async function findWithPassword(id) {
  return db('admins').where({ id: id }).first();
}

async function list() {
  return db('admins').select(publicColumns).where({ active: true, level: 'admin' }).orderBy('name');
}

async function team(superId) {
  return db('admins').select(publicColumns).where({ super_id: superId }).orderBy('name');
}

function byAdmin(q, column, adminId) {
  if (Array.isArray(adminId)) q.whereIn(column, adminId);
  else if (adminId) q.where(column, adminId);
  return q;
}

async function recentActions(limit, adminId) {
  var [payments, announcements, polls] = await Promise.all([
    byAdmin(db('payments as p')
      .join('admins as a', 'a.id', 'p.recorded_by')
      .join('invoices as i', 'i.id', 'p.invoice_id')
      .join('units as u', 'u.id', 'i.unit_id')
      .select('p.id', 'a.name', 'u.code', 'p.amount', 'p.method', 'p.created_at as at')
      .orderBy('p.created_at', 'desc')
      .limit(limit), 'p.recorded_by', adminId),
    byAdmin(db('announcements as n')
      .join('admins as a', 'a.id', 'n.created_by')
      .select('n.id', 'a.name', 'n.title', 'n.created_at as at')
      .orderBy('n.created_at', 'desc')
      .limit(limit), 'n.created_by', adminId),
    byAdmin(db('polls as p')
      .join('admins as a', 'a.id', 'p.created_by')
      .select('p.id', 'a.name', 'p.title', 'p.created_at as at')
      .orderBy('p.created_at', 'desc')
      .limit(limit), 'p.created_by', adminId),
  ]);

  return []
    .concat(
      payments.map(function (r) { return { ...r, type: 'payment' }; }),
      announcements.map(function (r) { return { ...r, type: 'announcement' }; }),
      polls.map(function (r) { return { ...r, type: 'poll' }; })
    )
    .sort(function (a, b) { return new Date(b.at) - new Date(a.at); })
    .slice(0, limit);
}

async function monthCounts(adminId) {
  var from = monthStart();
  var count = function (table, column, date) {
    return byAdmin(db(table).select(column + ' as id').count({ n: '*' }).where(date, '>=', from).groupBy(column), column, adminId);
  };
  var rows = await Promise.all([
    count('payments', 'recorded_by', 'paid_at'),
    count('announcements', 'created_by', 'created_at'),
    count('polls', 'created_by', 'created_at'),
  ]);
  var ids = [].concat(adminId);
  var out = Object.fromEntries(ids.map(function (id) { return [id, { payments: 0, announcements: 0, polls: 0 }]; }));
  ['payments', 'announcements', 'polls'].forEach(function (key, i) {
    rows[i].forEach(function (r) { if (out[r.id]) out[r.id][key] = Number(r.n); });
  });
  return Array.isArray(adminId) ? out : out[adminId];
}

module.exports = { ...base, findForLogin, findWithPassword, list, team, recentActions, monthCounts };
