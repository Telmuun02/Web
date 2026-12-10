/**
 * Push мэдэгдэл (утасны апп, Expo Push API) — апп хаалттай үед ч мэдэгдэл очно.
 * API өгөгдөл өөрчилсний дараа (worker.js, hub-ийн kick-тэй хамт) болон cron-ий дараа change_log-ийн шинэ мөрүүдээс:
 *   шинэ зарлал, санал хураалт → тухайн орцны (орцгүй бол бүх) оршин суугчид; зарлалгүй эхэлсэн хурал → мөн адил;
 *   шинэ нэхэмжлэл → тэр тоотынхонд; хүсэлт шинэчлэгдсэн → илгээсэн хүнд; шинэ хүсэлт → бүх ажилтанд.
 * push_cursor (migration 0031) — аль мөр хүртэл илгээсэн; UPDATE ... WHERE last_id = хуучин — зэрэг ажилласан 2 хүсэлт давхар илгээхгүй.
 * Expo "DeviceNotRegistered" буцаасан (апп устгасан) token-ыг устгана. data.url — апп дээр дарахад нээх хуудас.
 *
 * save(type, id, token) - төхөөрөмжийн token-ыг хэрэглэгчид холбоно (өөр хүн өмнө нь нэвтэрсэн байсан бол солино)
 * remove(token) - гарахад token-ыг устгана
 * run() - шинэ өөрчлөлтүүдийг мэдэгдэл болгон илгээнэ (send); алдааг зөвхөн log-д бичнэ — API хариуд нөлөөлөхгүй
 * send() - (дотоод) run-ий үндсэн хэсэг
 * tokens(type, filter) - (дотоод) 'user' | 'admin' token-ууд; filter(q) — users (u), units (un)-аар шүүнэ
 * messagesFor(c) - (дотоод) нэг өөрчлөлт → [{ to, title, body, data: { url } }]
 */

var db = require('../db');
var logger = require('./logger');

var log = logger.child({ module: 'push' });
var EXPO = 'https://exp.host/--/api/v2/push/send';
var TABLES = ['announcements', 'polls', 'meetings', 'invoices', 'requests'];
var STATUS = { open: 'засварчин томилогдлоо', in_progress: 'засвар эхэллээ', resolved: 'шийдэгдлээ', rejected: 'татгалзлаа' };

async function save(type, id, token) {
  await db('push_tokens').insert({ token: token, user_type: type, user_id: id }).onConflict('token').merge();
}

async function remove(token) {
  await db('push_tokens').where({ token: token }).del();
}

function tokens(type, filter) {
  var q = db('push_tokens as p').select('p.token').where('p.user_type', type);
  if (type === 'user') q.join('users as u', 'u.id', 'p.user_id').join('units as un', 'un.id', 'u.unit_id');
  if (filter) filter(q);
  return q;
}

async function messagesFor(c) {
  var row = await db(c.tbl).where({ id: c.row_id }).first();
  if (!row) return [];
  var to = [];
  var title, body, url;
  var entrance = function (q) {
    if (row.entrance_id) q.where('un.entrance_id', row.entrance_id);
  };

  if (c.op === 'insert' && (c.tbl === 'announcements' || c.tbl === 'polls')) {
    to = await tokens('user', entrance);
    title = c.tbl === 'polls' ? 'Шинэ санал хураалт' : 'Шинэ зарлал';
    body = row.title;
    url = '/news';
  } else if (c.op === 'insert' && c.tbl === 'meetings') {
    if (await db('announcements').where({ meeting_id: row.id }).first()) return [];
    to = await tokens('user', entrance);
    title = 'Хурал';
    body = row.title;
    url = '/meeting';
  } else if (c.op === 'insert' && c.tbl === 'invoices') {
    to = await tokens('user', (q) => q.where('u.unit_id', row.unit_id));
    title = 'Шинэ нэхэмжлэл';
    body = row.period + ' · ' + Number(row.amount).toLocaleString('en-US') + '₮';
    url = '/pay';
  } else if (c.op === 'update' && c.tbl === 'requests' && row.created_by && (row.status !== 'open' || row.assigned_to)) {
    to = await tokens('user', (q) => q.where('u.id', row.created_by));
    title = 'Хүсэлт';
    body = row.title + ' — ' + STATUS[row.status];
    url = '/requests';
  } else if (c.op === 'insert' && c.tbl === 'requests') {
    to = await tokens('admin');
    title = 'Шинэ хүсэлт';
    body = row.title;
    url = '/admin/requests';
  }
  return to.map((t) => ({ to: t.token, title: title, body: body, sound: 'default', data: { url: url } }));
}

async function send() {
  var cursor = await db('push_cursor').where({ id: 1 }).first();
  var top = await db('change_log').max({ id: 'id' }).first();
  if (!cursor || !top.id || top.id <= cursor.last_id) return;
  var claimed = await db('push_cursor').where({ id: 1, last_id: cursor.last_id }).update({ last_id: top.id });
  if (!claimed) return;

  var list = await db('change_log').where('id', '>', cursor.last_id).where('id', '<=', top.id).whereIn('tbl', TABLES).orderBy('id');
  var seen = new Set();
  list = list.filter((c) => !seen.has(c.tbl + c.op + c.row_id) && seen.add(c.tbl + c.op + c.row_id));
  var messages = (await Promise.all(list.map(messagesFor))).flat();

  for (var i = 0; i < messages.length; i += 100) {
    var batch = messages.slice(i, i + 100);
    var res = await fetch(EXPO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(batch) });
    var { data } = await res.json();
    var dead = (data || []).map((r, k) => r.details && r.details.error === 'DeviceNotRegistered' && batch[k].to).filter(Boolean);
    if (dead.length) await db('push_tokens').whereIn('token', dead).del();
  }
  if (messages.length) log.info({ changes: list.length, sent: messages.length }, 'Push илгээлээ');
}

function run() {
  return send().catch((err) => log.error({ err: err }, 'Push илгээж чадсангүй'));
}

module.exports = { save, remove, run };
