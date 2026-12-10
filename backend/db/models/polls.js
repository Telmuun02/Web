/**
 * Polls - санал хураалт (polls, poll_options, poll_votes хүснэгтүүд)
 * Нэг тоот нэг санал хураалтад нэг л санал өгнө
 *
 * base: all, find, where, create, update, remove
 * active() - одоо явагдаж байгаа санал хураалтууд
 * results(id) - сонголт бүрийн санал, ирц, босгод хүрсэн эсэх. Массив өгвөл олныг нь зэрэг 3 query-гээр (тус бүрт 3 биш)
 * createWithOptions(data, labels) - санал хураалт сонголтуудтай нь хамт үүсгэнэ (db.batch — нэг transaction)
 * vote(pollId, optionId, userId) - санал өгөх, тоотыг оршин суугчаас авна. Тоот аль хэдийн өгсөн бол саналаа солино
 * voteStats(pollId) - нийт санал, сүүлийн 1 цагийнх
 * recentVotes(pollId, limit) - сүүлд санал өгсөн тоотууд
 * Санал хураалт бүх байрных (entrance_id = NULL) эсвэл нэг орцных — ирцийг тухайн орцны тоотоор тооцно
 * unitCounts() - (дотоод) entranceId → тоотын тоо (null бол бүх байр) функц
 * list(entranceId) - санал хураалтууд, status (upcoming/active/ended), yes_votes, entrance_number-тэй.
 *   entranceId өгвөл зөвхөн бүх байрных + тэр орцных
 * votesOfUnit(unitId) - тоотын өгсөн саналууд { [poll_id]: option_id }
 */

var db = require('..');
var { now } = require('../sql');
var createModel = require('./base');

var base = createModel('polls');

async function active() {
  return db('polls')
    .where('starts_at', '<=', now())
    .where('ends_at', '>', now())
    .orderBy('ends_at');
}

async function results(id) {
  var ids = [].concat(id);
  var [polls, options, unitsIn] = await Promise.all([
    db('polls').whereIn('id', ids),
    db('poll_options as o')
      .leftJoin('poll_votes as v', 'v.option_id', 'o.id')
      .select('o.id', 'o.poll_id', 'o.label')
      .count({ votes: 'v.id' })
      .whereIn('o.poll_id', ids)
      .groupBy('o.id', 'o.poll_id', 'o.label', 'o.position')
      .orderBy('o.position'),
    unitCounts(),
  ]);

  var out = ids.map(function (pid) {
    var poll = polls.find(function (p) { return p.id === Number(pid); });
    if (!poll) return null;
    var totalUnits = unitsIn(poll.entrance_id);
    var voted = 0;
    poll.options = options
      .filter(function (o) { return o.poll_id === poll.id; })
      .map(function (o) {
        voted += Number(o.votes);
        return { id: o.id, label: o.label, votes: Number(o.votes) };
      });
    poll.voted_units = voted;
    poll.total_units = totalUnits;
    poll.turnout_percent = totalUnits ? Math.round((voted / totalUnits) * 100) : 0;
    poll.quorum_reached = poll.turnout_percent >= poll.threshold_percent;
    return poll;
  });
  return Array.isArray(id) ? out.filter(Boolean) : out[0];
}

async function createWithOptions(data, labels) {
  var newPollId = db.raw('(SELECT MAX(id) FROM polls)');

  var [inserted] = await db.batch([
    db('polls').insert(data).returning('id'),
    db('poll_options').insert(
      labels.map(function (label, i) {
        return { poll_id: newPollId, label: label, position: i };
      })
    ),
  ]);
  return results(inserted.rows[0].id);
}

async function vote(pollId, optionId, userId) {
  var option = await db('poll_options').where({ id: optionId, poll_id: pollId }).first();
  var user = await db('users').where({ id: userId }).first();
  if (!option || !user || !user.unit_id) return null;

  await db('poll_votes')
    .insert({ poll_id: pollId, option_id: optionId, unit_id: user.unit_id, user_id: userId })
    .onConflict(['poll_id', 'unit_id'])
    .merge({ option_id: optionId, user_id: userId, created_at: now() });
  return results(pollId);
}

async function voteStats(pollId) {
  var row = await db('poll_votes')
    .where('poll_id', pollId)
    .select(db.raw("COUNT(*) AS votes, COALESCE(SUM(created_at >= datetime('now', '+8 hours', '-1 hours')), 0) AS last_hour"))
    .first();
  return { votes: Number(row.votes), lastHour: Number(row.last_hour) };
}

async function recentVotes(pollId, limit) {
  return db('poll_votes as v')
    .join('units as u', 'u.id', 'v.unit_id')
    .where('v.poll_id', pollId)
    .select('u.code', 'v.created_at')
    .orderBy('v.created_at', 'desc')
    .limit(limit);
}

async function unitCounts() {
  var rows = await db('units').select('entrance_id').count({ n: '*' }).groupBy('entrance_id');
  var by = {};
  var all = 0;
  rows.forEach(function (r) {
    by[r.entrance_id] = Number(r.n);
    all += Number(r.n);
  });
  return function (entranceId) { return entranceId ? by[entranceId] || 0 : all; };
}

async function list(entranceId) {
  var votes = db('poll_votes').select('poll_id').count({ votes: '*' }).groupBy('poll_id').as('v');
  var yesVotes = db.raw(
    '(SELECT COUNT(*) FROM poll_votes pv JOIN poll_options po ON po.id = pv.option_id' +
      ' WHERE pv.poll_id = p.id AND po.position = 0) AS yes_votes'
  );

  var query = db('polls as p')
    .leftJoin('entrances as e', 'e.id', 'p.entrance_id')
    .leftJoin(votes, 'v.poll_id', 'p.id')
    .select('p.*', 'e.number as entrance_number', db.raw('COALESCE(v.votes, 0) AS votes'), yesVotes)
    .orderBy('p.starts_at', 'desc');
  if (entranceId) query.where(function () { this.whereNull('p.entrance_id').orWhere('p.entrance_id', entranceId); });

  var [rows, unitsIn] = await Promise.all([query, unitCounts()]);

  var current = new Date();
  return rows.map(function (r) {
    var status = new Date(r.starts_at) > current ? 'upcoming' : new Date(r.ends_at) <= current ? 'ended' : 'active';
    var count = Number(r.votes);
    var totalUnits = unitsIn(r.entrance_id);
    return {
      ...r,
      votes: count,
      yes_votes: Number(r.yes_votes),
      total_units: totalUnits,
      turnout_percent: totalUnits ? Math.round((count / totalUnits) * 100) : 0,
      status: status,
    };
  });
}

async function votesOfUnit(unitId) {
  var rows = await db('poll_votes').select('poll_id', 'option_id').where('unit_id', unitId);
  var map = {};
  rows.forEach(function (r) {
    map[r.poll_id] = r.option_id;
  });
  return map;
}

module.exports = { ...base, active, results, createWithOptions, vote, voteStats, recentVotes, list, votesOfUnit };
