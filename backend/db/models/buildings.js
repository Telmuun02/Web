/**
 * Байр (buildings): банкны данс унших, хадгалах, орцны байр.
 */

var db = require('..');
var { now } = require('../sql');
var createModel = require('./base');

var base = createModel('buildings');

async function bank() {
  return (await db('buildings').select('bank_name', 'bank_account', 'bank_receiver').orderBy('id').first()) || null;
}

async function setBank(data) {
  return db('buildings').update({ ...data, updated_at: now() });
}

async function forEntrance(entranceId) {
  return db('buildings as b').join('entrances as e', 'e.building_id', 'b.id').where('e.id', entranceId).select('b.*').first();
}

module.exports = { ...base, bank, setBank, forEntrance };
