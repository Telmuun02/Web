/**
 * Миний өрөө - /api/resident/room
 * Хуудас: resident Room (/room)
 *
 * show - айлын од, өрөөнд байгаа тавилга, дэлгүүрийн жагсаалт ба өнгөнүүд (lib/furniture.js)
 *   GET /api/resident/room → { stars, items: [{ id, item, x, z, rotation, color }], catalog, colors }
 * buy - тавилга авна: од хасагдаж, x, z, rotation-д (өгөөгүй бол шалны эхний сул зайд) байрлана
 *   POST /api/resident/room/items { item, color?, x?, z?, rotation? } → { stars, item }
 *   400 — тавилга эсвэл өнгө буруу, од хүрэлцэхгүй, эсвэл өрөөнд зай алга
 * update - өөрийн тавилгыг зөөх, эргүүлэх, өнгө солих
 *   PATCH /api/resident/room/items/:id { x?, z?, rotation?, color? } → { item }
 *   400 — шалнаас гарсан, өөр тавилгатай давхацсан, эсвэл өнгө буруу; 404 — тавилга олдсонгүй
 * sell - тавилга зарна: устгагдаж, үнийн тал нь (дээш бүхэлчилсэн) од буцна
 *   DELETE /api/resident/room/items/:id → { stars }; 404 — тавилга олдсонгүй
 * album - жил бүрийн сүүлд хадгалагдсан өрөө (RoomItems.snapshot)
 *   GET /api/resident/room/album → [{ year, items }]
 *
 * Дотоод туслах (x, z — тавилгын хойд-зүүн нүд; rotation 1, 3 үед w, d солигдоно):
 *   cells(item) - тавилгын эзлэх нүднүүд ['x,z', ...]
 *   fits(item, others) - 8×8 шалан дотор, бусадтай давхцахгүй эсэх
 *   freeSpot(items, key) - тавилга багтах эхний { x, z }, алга бол null
 */

var { RoomItems } = require('../../db/models');
var furniture = require('../../lib/furniture');
var { currentResident, noUnit } = require('./helpers');

var SIZE = 8;

function cells(it) {
  var f = furniture.find(it.item) || { w: 1, d: 1 };
  var w = it.rotation % 2 ? f.d : f.w;
  var d = it.rotation % 2 ? f.w : f.d;
  var list = [];
  for (var dx = 0; dx < w; dx++) for (var dz = 0; dz < d; dz++) list.push([it.x + dx, it.z + dz]);
  return list;
}

function fits(it, others) {
  var taken = {};
  others.forEach(function (o) { cells(o).forEach(function (c) { taken[c.join(',')] = true; }); });
  return cells(it).every(function (c) {
    return c[0] >= 0 && c[1] >= 0 && c[0] < SIZE && c[1] < SIZE && !taken[c.join(',')];
  });
}

function freeSpot(items, key) {
  for (var z = 0; z < SIZE; z++) {
    for (var x = 0; x < SIZE; x++) {
      if (fits({ item: key, x: x, z: z, rotation: 0 }, items)) return { x: x, z: z };
    }
  }
  return null;
}

async function show(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);
    var items = await RoomItems.forUnit(me.unit.id);
    res.json({ stars: me.unit.stars, items: items, catalog: furniture.CATALOG, colors: furniture.COLORS });
  } catch (err) {
    next(err);
  }
}

async function buy(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);

    var f = furniture.find(req.body && req.body.item);
    if (!f) return res.status(400).json({ error: 'Ийм тавилга алга' });
    var color = req.body.color || null;
    if (color && !furniture.validColor(color)) return res.status(400).json({ error: 'Ийм өнгө алга' });
    if (me.unit.stars < f.price) return res.status(400).json({ error: 'Од хүрэлцэхгүй байна' });

    var items = await RoomItems.forUnit(me.unit.id);
    var spot;
    if (req.body.x !== undefined) {
      spot = { item: f.key, x: Number(req.body.x), z: Number(req.body.z), rotation: ((Number(req.body.rotation) || 0) % 4 + 4) % 4 };
      if (![spot.x, spot.z, spot.rotation].every(Number.isInteger) || !fits(spot, items)) {
        return res.status(400).json({ error: 'Тэнд багтахгүй байна' });
      }
    } else {
      spot = freeSpot(items, f.key);
      if (!spot) return res.status(400).json({ error: 'Өрөөнд зай алга' });
      spot.rotation = 0;
    }

    var item = await RoomItems.buy(me.unit.id, f, spot, color);
    if (!item) return res.status(400).json({ error: 'Од хүрэлцэхгүй байна' });
    res.json({ stars: me.unit.stars - f.price, item: item });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);

    var items = await RoomItems.forUnit(me.unit.id);
    var id = Number(req.params.id);
    var old = items.find(function (it) { return it.id === id; });
    if (!old) return res.status(404).json({ error: 'Тавилга олдсонгүй' });

    var body = req.body || {};
    var next_ = {
      item: old.item,
      x: body.x !== undefined ? Number(body.x) : old.x,
      z: body.z !== undefined ? Number(body.z) : old.z,
      rotation: body.rotation !== undefined ? ((Number(body.rotation) % 4) + 4) % 4 : old.rotation,
      color: body.color !== undefined ? body.color : old.color,
    };
    if (![next_.x, next_.z, next_.rotation].every(Number.isInteger)) return res.status(400).json({ error: 'Байршил буруу' });
    if (next_.color && !furniture.validColor(next_.color)) return res.status(400).json({ error: 'Ийм өнгө алга' });
    if (!fits(next_, items.filter(function (it) { return it.id !== id; }))) {
      return res.status(400).json({ error: 'Тэнд багтахгүй байна' });
    }

    var item = await RoomItems.update(id, { x: next_.x, z: next_.z, rotation: next_.rotation, color: next_.color });
    res.json({ item: item });
  } catch (err) {
    next(err);
  }
}

async function sell(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);

    var id = Number(req.params.id);
    var it = (await RoomItems.forUnit(me.unit.id)).find(function (i) { return i.id === id; });
    if (!it) return res.status(404).json({ error: 'Тавилга олдсонгүй' });

    var f = furniture.find(it.item);
    var refund = f ? Math.ceil(f.price / 2) : 0;
    await RoomItems.sell(me.unit.id, id, refund);
    res.json({ stars: me.unit.stars + refund });
  } catch (err) {
    next(err);
  }
}

async function album(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);
    res.json(await RoomItems.album(me.unit.id));
  } catch (err) {
    next(err);
  }
}

module.exports = { show, buy, update, sell, album };
