/**
 * Хурлын бичлэг (recordings): сүүлийн бичлэгүүд.
 */

var db = require('..');
var createModel = require('./base');

var base = createModel('recordings', { timestamps: false });

async function recent(limit) {
  return db('recordings as r')
    .leftJoin('admins as a', 'a.id', 'r.admin_id')
    .where('r.status', 'ready')
    .select('r.id', 'r.title', 'r.size', 'r.duration', 'r.created_at', 'a.name as admin_name')
    .orderBy('r.id', 'desc')
    .limit(limit);
}

module.exports = { ...base, recent };
