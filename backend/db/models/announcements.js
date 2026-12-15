/**
 * Зарлал (announcements): жагсаалт, үүсгэх, орцонд хамаарах зарлал.
 */

var db = require('..');
var createModel = require('./base');

var base = createModel('announcements');

var commentCount = db.raw('(SELECT COUNT(*) FROM announcement_comments c WHERE c.announcement_id = a.id) AS comment_count');

function toAudience(row) {
  var { entrance_number, ...rest } = row;
  return { ...rest, audience: entrance_number == null ? 'all' : String(entrance_number) };
}

async function list(limit) {
  var rows = await db('announcements as a')
    .leftJoin('admins as s', 's.id', 'a.created_by')
    .leftJoin('entrances as e', 'e.id', 'a.entrance_id')
    .select('a.*', 's.name as created_by_name', 'e.number as entrance_number', commentCount)
    .orderBy('a.created_at', 'desc')
    .orderBy('a.id', 'desc')
    .limit(limit || 50);
  return rows.map(toAudience);
}

async function find(id) {
  var row = await db('announcements as a')
    .leftJoin('entrances as e', 'e.id', 'a.entrance_id')
    .select('a.*', 'e.number as entrance_number')
    .where('a.id', id)
    .first();
  return row && toAudience(row);
}

async function create(data) {
  var created = await base.create(data);
  return find(created.id);
}

async function forEntrance(entranceId, limit) {
  var rows = await db('announcements as a')
    .leftJoin('entrances as e', 'e.id', 'a.entrance_id')
    .select('a.id', 'a.title', 'a.body', 'a.important', 'a.meeting_id', 'a.created_at', 'e.number as entrance_number', commentCount)
    .where(function () {
      this.whereNull('a.entrance_id').orWhere('a.entrance_id', entranceId);
    })
    .orderBy([{ column: 'a.created_at', order: 'desc' }, { column: 'a.id', order: 'desc' }])
    .limit(limit || 30);
  return rows.map(toAudience);
}

module.exports = { ...base, list, find, create, forEntrance };
