/**
 * room_items — айлын 3D өрөөнд байгаа тавилга (тоотынх)
 *
 * base: all, find, where, create, update, remove
 * forUnit(unitId) - тоотын тавилгууд
 * sell(unitId, id, refund) - тавилгыг устгаад одыг буцаана (db.batch — нэг transaction)
 * buy(unitId, furniture, spot, color) - одыг хасаад (хүрэлцэхгүй бол false) тавилгыг spot ({ x, z, rotation }) -д нэмнэ → шинэ мөр
 */

var db = require('..');
var createModel = require('./base');

var base = createModel('room_items', { timestamps: false });

async function forUnit(unitId) {
  return db('room_items').where({ unit_id: unitId }).orderBy('id');
}

async function buy(unitId, furniture, spot, color) {
  var changed = await db('units')
    .where('id', unitId)
    .where('stars', '>=', furniture.price)
    .update({ stars: db.raw('stars - ?', [furniture.price]) });
  if (!changed) return false;
  return base.create({ unit_id: unitId, item: furniture.key, x: spot.x, z: spot.z, rotation: spot.rotation, color: color || null });
}

async function sell(unitId, id, refund) {
  await db.batch([
    db('room_items').where({ id: id, unit_id: unitId }).del(),
    db('units').where('id', unitId).update({ stars: db.raw('stars + ?', [refund]) }),
  ]);
}

module.exports = { ...base, forUnit, buy, sell };
