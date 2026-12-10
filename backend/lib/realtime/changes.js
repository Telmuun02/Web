/**
 * Realtime-ийн логик — change_log-оос шинэ өөрчлөлтийг уншиж, хэн аль хүснэгтийг харахыг шийднэ.
 * Client руу зөвхөн { type: 'change', tables: [...], inserted: [...] } очно — хуудас тухайн хүснэгтээс хамаарвал API-аас дахин татна.
 * inserted — шинэ мөр нэмэгдсэн хүснэгтүүд (жишээ нь төлбөр орж ирэхэд ажилтанд дуу гаргана)
 *
 * latestId() - change_log-ийн хамгийн сүүлийн id (анх холбогдоход хуучин өөрчлөлтийг алгасна)
 * read(afterId) - afterId-аас хойшхи өөрчлөлтүүд
 * tablesFor(client, list) - client-д харагдах өөрчлөлт { tables, inserted }:
 *   ажилтан бүгдийг, оршин суугч нийтийнхийг болон өөрийн тоотынхыг л харна.
 *   СӨХ-тэй хувийн чатын мессеж (chat_messages, unit_id-тай — migration 0029) зөвхөн тэр тоотод очно
 */

var db = require('../../db');

var PUBLIC_TABLES = ['announcements', 'announcement_comments', 'polls', 'poll_votes', 'meetings', 'chat_messages', 'expenses', 'published_reports', 'recordings'];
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
