/**
 * Сарын төлбөрийн задаргаа (fees): унших, бүхэлд нь солих.
 */

var db = require('..');

async function list() {
  return db('fees').select('name', 'amount').orderBy('position');
}

async function replace(fees) {
  await db.batch([
    db('fees').del(),
    db('fees').insert(fees.map(function (f, i) { return { position: i, name: f.name, amount: f.amount }; })),
  ]);
}

module.exports = { list, replace };
