/**
 * Орц (entrances): жагсаалт, дугаараар хайх.
 */

var db = require('..');
var createModel = require('./base');

var base = createModel('entrances');

async function list() {
  var q = db('entrances as e')
    .leftJoin('users as l', 'l.id', 'e.leader_id')
    .leftJoin('admins as m', 'm.id', 'e.manager_id')
    .select('e.*', 'l.name as leader_name', 'm.name as manager_name')
    .select(db.raw('(SELECT COUNT(*) FROM units u WHERE u.entrance_id = e.id) AS units'))
    .orderBy(['e.building_id', 'e.number']);

  var rows = await q;
  return rows.map(function (r) {
    return { ...r, units: Number(r.units) };
  });
}

async function byNumber(number) {
  if (!/^\d+$/.test(String(number))) return undefined;
  return db('entrances').where({ number: Number(number) }).orderBy('building_id').first();
}

module.exports = { ...base, list, byNumber };
