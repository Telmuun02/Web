/**
 * Sim - realtime симулятор (/api/sim) — санамсаргүй өгөгдөл сонгох, үүсгэсэн мөрөө sim_rows-д тэмдэглэх
 *
 * mark(tbl, rowId) - симулятор үүсгэсэн мөрийг тэмдэглэнэ (tbl нь TABLES-ийн нэг)
 * unpaidInvoice() - энэ сарын бүрэн төлөгдөөгүй санамсаргүй нэхэмжлэл, үлдэгдэл (left), тоотын кодтой
 * resident(poll, skipUnits) - тоотод холбогдсон санамсаргүй оршин суугч. poll өгвөл тэр санал хураалтад санал өгөөгүй, хамрах орцны тоотоос.
 *   skipUnits — эдгээр тоотыг алгасна ("утас"-нуудыг хэрэглэгч өөрөө дарна)
 * simRequest() - симуляторын нээлттэй санамсаргүй хүсэлт (жинхэнэ хүсэлтийг хаахгүй)
 * options(pollId) - санал хураалтын сонголтууд
 * vote(pollId, optionId, user) - санал нэмээд id-г буцаана
 * state() - "Клиент дээр яг одоо": энэ сарын төлөлт, нээлттэй хүсэлт, идэвхтэй санал хураалтын санал, өнөөдрийн чат, идэвхтэй анхааруулга, sim мөрийн тоо
 * polls() - симуляторын санал хураалтууд + одоо идэвхтэй жинхэнэ санал хураалтууд (шинээс нь), Polls.results-ийн хэлбэрээр + open, sim
 * phones() - "утас" болох 3 оршин суугч — өөр өөр тоотоос (тоот бүрийн эхний хэрэглэгч, id-гаар эхний 3, өөрчлөгдөхгүй), орцтой, өгсөн саналтай { [pollId]: optionId }
 * createPoll(title, labels) - бүх байрны санал хураалт: одооноос 7 хоног, босго 50%
 * isSimPoll(id) - симуляторын санал хураалт мөн эсэх
 * closePoll(id) - ends_at = одоо
 * clear() - sim_rows-д байгаа бүх мөрийг устгана (төлбөрийн нэхэмжлэлийн төлөвийг буцаан тооцно; нэмэгдсэн од буцахгүй).
 *   Хариу: устгасан мөрийн тоо
 */

var db = require('..');
var { NOW, now, today, monthStart } = require('../sql');
var Invoices = require('./invoices');
var Requests = require('./requests');
var Polls = require('./polls');
var time = require('../../lib/time');

var TABLES = ['payments', 'requests', 'chat_messages', 'poll_votes', 'alerts', 'polls'];
var PHONES = 3;

function simIds(tbl) {
  return db('sim_rows').select('row_id').where('tbl', tbl);
}

async function mark(tbl, rowId) {
  if (!TABLES.includes(tbl)) throw new Error('sim_rows: ' + tbl);
  await db('sim_rows').insert({ tbl: tbl, row_id: rowId });
}

async function unpaidInvoice() {
  return db('invoices as i')
    .join('units as u', 'u.id', 'i.unit_id')
    .where('i.period', monthStart())
    .whereNot('i.status', 'paid')
    .select('i.id', 'u.code', db.raw('i.amount - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS left'))
    .orderByRaw('RANDOM()')
    .first();
}

async function resident(poll, skipUnits) {
  var q = db('users as us')
    .join('units as u', 'u.id', 'us.unit_id')
    .select('us.id', 'us.unit_id', 'u.code', 'u.entrance_id');
  if (poll) {
    q.whereNotExists(db('poll_votes as v').whereRaw('v.unit_id = us.unit_id').where('v.poll_id', poll.id));
    if (poll.entrance_id) q.where('u.entrance_id', poll.entrance_id);
  }
  if (skipUnits && skipUnits.length) q.whereNotIn('us.unit_id', skipUnits);
  return q.orderByRaw('RANDOM()').first();
}

async function simRequest() {
  return db('requests')
    .whereIn('id', simIds('requests'))
    .whereNotIn('status', ['resolved', 'rejected'])
    .orderByRaw('RANDOM()')
    .first();
}

async function options(pollId) {
  return db('poll_options').select('id', 'label').where('poll_id', pollId);
}

async function vote(pollId, optionId, user) {
  var [id] = await db('poll_votes').insert({ poll_id: pollId, option_id: optionId, unit_id: user.unit_id, user_id: user.id });
  return id;
}

async function state() {
  var [month, open, votes, units, chat, alerts, sim] = await Promise.all([
    Invoices.monthProgress(),
    Requests.openCount(),
    db('poll_votes as v').join('polls as p', 'p.id', 'v.poll_id').where('p.starts_at', '<=', now()).where('p.ends_at', '>', now()).count({ n: '*' }).first(),
    db('units').count({ n: '*' }).first(),
    db('chat_messages').where('created_at', '>=', today()).count({ n: '*' }).first(),
    db('alerts').whereNull('resolved_at').count({ n: '*' }).first(),
    db('sim_rows').count({ n: '*' }).first(),
  ]);
  return {
    paid: month.paid,
    invoices: month.total,
    open: open,
    votes: Number(votes.n),
    units: Number(units.n),
    chatToday: Number(chat.n),
    alerts: Number(alerts.n),
    simRows: Number(sim.n),
  };
}

async function polls() {
  var sims = await db('sim_rows').where('tbl', 'polls').pluck('row_id');
  var rows = await db('polls')
    .select('id', db.raw('ends_at > ' + NOW + ' AS open'))
    .whereIn('id', sims)
    .orWhere(function (q) { q.where('starts_at', '<=', now()).where('ends_at', '>', now()); })
    .orderBy('id', 'desc');
  var list = await Promise.all(rows.map(function (r) { return Polls.results(r.id); }));
  return list.map(function (p, i) { return { ...p, open: Boolean(rows[i].open), sim: sims.includes(p.id) }; });
}

async function phones() {
  var people = await db('users as us')
    .join('units as u', 'u.id', 'us.unit_id')
    .select('us.id', 'us.name', 'us.unit_id', 'u.code', 'u.entrance_id')
    .whereIn('us.id', db('users').min('id').whereNotNull('unit_id').groupBy('unit_id'))
    .orderBy('us.id')
    .limit(PHONES);
  var votes = await db('poll_votes')
    .select('unit_id', 'poll_id', 'option_id')
    .whereIn('unit_id', people.map(function (p) { return p.unit_id; }));
  return people.map(function (p) {
    var mine = {};
    votes.forEach(function (v) { if (v.unit_id === p.unit_id) mine[v.poll_id] = v.option_id; });
    return { ...p, votes: mine };
  });
}

async function createPoll(title, labels) {
  var start = new Date();
  var poll = await Polls.createWithOptions({
    title: title,
    description: 'Симулятор',
    threshold_percent: 50,
    starts_at: time.toDb(start),
    ends_at: time.toDb(new Date(start.getTime() + 7 * 86400000)),
    created_by: null,
    entrance_id: null,
  }, labels);
  await mark('polls', poll.id);
  return poll;
}

async function isSimPoll(id) {
  return Boolean(await db('sim_rows').where({ tbl: 'polls', row_id: id }).first());
}

async function closePoll(id) {
  await db('polls').where({ id: id }).update({ ends_at: now() });
}

async function clear() {
  var row = await db('sim_rows').count({ n: '*' }).first();
  var paid = "COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = invoices.id AND p.id NOT IN (SELECT row_id FROM sim_rows WHERE tbl = 'payments')), 0)";

  await db.batch([
    db('invoices')
      .whereIn('id', db('payments').select('invoice_id').whereIn('id', simIds('payments')))
      .update({
        status: db.raw('CASE WHEN ' + paid + " >= amount THEN 'paid' WHEN " + paid + " > 0 THEN 'partial' ELSE 'unpaid' END"),
        updated_at: now(),
      }),
    ...TABLES.map(function (t) { return db(t).whereIn('id', simIds(t)).del(); }),
    db('sim_rows').del(),
  ]);
  return Number(row.n);
}

module.exports = { mark, unpaidInvoice, resident, simRequest, options, vote, state, polls, phones, createPoll, isSimPoll, closePoll, clear };
