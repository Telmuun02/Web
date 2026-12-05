/**
 * Buildings - СӨХ-ийн удирддаг байр (buildings хүснэгт)
 * buildings ──< entrances ──< units
 *
 * base: all, find, where, create, update, remove
 * list() - байр бүр орц, тоотын тоо, хамгийн өндөр давхартай (тоолж гаргана)
 * bank() - төлбөр хүлээн авах данс { bank_name, bank_account, bank_receiver } (СӨХ нэг данстай — эхний байрных)
 * setBank(data) - дансыг бүх байрт солино
 * forEntrance(entranceId) - орцны байр
 */

var db = require('..');
var { now } = require('../sql');
var createModel = require('./base');

var base = createModel('buildings');

async function list() {
  var rows = await db('buildings as b')
    .select('b.*')
    .select(db.raw('(SELECT COUNT(*) FROM entrances e WHERE e.building_id = b.id) AS entrances'))
    .select(db.raw('(SELECT MAX(e.floors) FROM entrances e WHERE e.building_id = b.id) AS floors'))
    .select(db.raw('(SELECT COUNT(*) FROM units u JOIN entrances e ON e.id = u.entrance_id WHERE e.building_id = b.id) AS units'))
    .orderBy('b.id');
  return rows.map(function (r) {
    return { ...r, entrances: Number(r.entrances), units: Number(r.units) };
  });
}

async function bank() {
  return (await db('buildings').select('bank_name', 'bank_account', 'bank_receiver').orderBy('id').first()) || null;
}

async function setBank(data) {
  return db('buildings').update({ ...data, updated_at: now() });
}

async function forEntrance(entranceId) {
  return db('buildings as b').join('entrances as e', 'e.building_id', 'b.id').where('e.id', entranceId).select('b.*').first();
}

module.exports = { ...base, list, bank, setBank, forEntrance };
