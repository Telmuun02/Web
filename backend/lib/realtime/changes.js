var db = require('../../db');

var PUBLIC_TABLES = ['announcements', 'announcement_comments', 'polls', 'poll_votes', 'poll_comments', 'meetings', 'chat_messages', 'expenses', 'published_reports', 'recordings'];
var UNIT_TABLES = ['invoices', 'payments', 'requests', 'users', 'units'];

async function latestId() {
  var row = await db('change_log').max({ id: 'id' }).first();
  return (row && row.id) || 0;
}

async function read(afterId) {
  return db('change_log').where('id', '>', afterId).orderBy('id').limit(200);
}

function tablesFor(client, list) {
  var tables = new Set();
  var inserted = new Set();
  list.forEach(function (c) {
    var unitOnly = UNIT_TABLES.includes(c.tbl) || (c.tbl === 'chat_messages' && c.unit_id != null);
    var visible = unitOnly ? c.unit_id === client.unitId : PUBLIC_TABLES.includes(c.tbl);
    if (client.role === 'admin' || visible) {
      tables.add(c.tbl);
      if (c.op === 'insert') inserted.add(c.tbl);
    }
  });
  return { tables: Array.from(tables), inserted: Array.from(inserted) };
}

module.exports = { latestId, read, tablesFor };
