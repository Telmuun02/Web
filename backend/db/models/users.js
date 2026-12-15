/**
 * Оршин суугчид (users): нэвтрэх, тоо, сүүлд бүртгүүлсэн.
 */

var db = require('..');
var createModel = require('./base');

var publicColumns = ['id', 'unit_id', 'name', 'phone', 'email', 'created_at', 'updated_at'];

var base = createModel('users', { columns: publicColumns });

async function findForLogin(login) {
  return db('users').where({ email: login }).orWhere({ phone: login }).first();
}

async function residentCount() {
  var q = db('users').whereNotNull('unit_id').count({ n: '*' }).first();
  var row = await q;
  return Number(row.n);
}

async function recentResidents(limit) {
  var q = db('users as s')
    .leftJoin('units as u', 'u.id', 's.unit_id')
    .whereNotNull('s.unit_id')
    .select('s.name', 'u.code', 's.created_at')
    .orderBy([{ column: 's.created_at', order: 'desc' }, { column: 's.id', order: 'desc' }])
    .limit(limit);
  return q;
}

module.exports = { ...base, findForLogin, residentCount, recentResidents };
