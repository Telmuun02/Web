/**
 * Alerts - байрны анхааруулга (alerts хүснэгт): лифт, камер, дулаан
 *
 * base: all, find, where, create, update, remove
 * active() - хүлээж аваагүй анхааруулгууд, шинээс нь
 * resolve(id, adminId) - "Хүлээж авлаа": resolved_at, resolved_by тэмдэглэнэ. Олдохгүй / аль хэдийн авсан бол null
 */

var db = require('..');
var { now } = require('../sql');
var createModel = require('./base');

var base = createModel('alerts');

async function active() {
  return db('alerts').select('id', 'kind', 'title', 'note', 'created_at').whereNull('resolved_at').orderBy('created_at', 'desc');
}

async function resolve(id, adminId) {
  var n = await db('alerts').where({ id: id }).whereNull('resolved_at').update({ resolved_at: now(), resolved_by: adminId });
  return n ? base.find(id) : null;
}

module.exports = { ...base, active, resolve };
