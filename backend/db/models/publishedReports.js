/**
 * PublishedReports - шилэн данс: оршин суугчдад нийтэлсэн сарууд (published_reports хүснэгт, period нь түлхүүр)
 *
 * query() - (дотоод) нийтэлсэн даргын нэртэй, шинээс нь
 * list() - нийтэлсэн сарууд { period, published_at, published_by_name }
 * find(period) - нэг сар эсвэл undefined
 * publish(period, adminId) - нийтлэнэ (аль хэдийн нийтэлсэн бол өөрчлөгдөхгүй)
 * unpublish(period) - буцааж нууна
 */

var db = require('..');

function query() {
  return db('published_reports as r')
    .leftJoin('admins as a', 'a.id', 'r.published_by')
    .select('r.period', 'r.published_at', 'a.name as published_by_name')
    .orderBy('r.period', 'desc');
}

async function list() {
  return query();
}

async function find(period) {
  return query().where('r.period', period).first();
}

async function publish(period, adminId) {
  return db.raw('INSERT OR IGNORE INTO published_reports (period, published_by) VALUES (?, ?)', [period, adminId]);
}

async function unpublish(period) {
  return db('published_reports').where({ period: period }).del();
}

module.exports = { list, find, publish, unpublish };
