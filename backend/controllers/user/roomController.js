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

function turn(value) {
  return ((Number(value) || 0) % 4 + 4) % 4;
}

function freeSpot(items, key) {
  for (var z = 0; z < SIZE; z++) {
    for (var x = 0; x < SIZE; x++) {
      if (fits({ item: key, x: x, z: z, rotation: 0 }, items)) return { x: x, z: z };
    }
  }
  return null;
}

async function show(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);
  var items = await RoomItems.forUnit(me.unit.id);
  res.json({ stars: me.unit.stars, items: items, catalog: furniture.CATALOG, colors: furniture.COLORS });
}

async function buy(req, res) {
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
    spot = { item: f.key, x: Number(req.body.x), z: Number(req.body.z), rotation: turn(req.body.rotation) };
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
}

async function update(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var items = await RoomItems.forUnit(me.unit.id);
  var id = Number(req.params.id);
  var old = items.find(function (it) { return it.id === id; });
  if (!old) return res.status(404).json({ error: 'Тавилга олдсонгүй' });

  var body = req.body || {};
  var placed = {
    item: old.item,
    x: body.x !== undefined ? Number(body.x) : old.x,
    z: body.z !== undefined ? Number(body.z) : old.z,
    rotation: body.rotation !== undefined ? turn(body.rotation) : old.rotation,
    color: body.color !== undefined ? body.color : old.color,
  };
  if (![placed.x, placed.z, placed.rotation].every(Number.isInteger)) return res.status(400).json({ error: 'Байршил буруу' });
  if (placed.color && !furniture.validColor(placed.color)) return res.status(400).json({ error: 'Ийм өнгө алга' });
  if (!fits(placed, items.filter(function (it) { return it.id !== id; }))) {
    return res.status(400).json({ error: 'Тэнд багтахгүй байна' });
  }

  var item = await RoomItems.update(id, { x: placed.x, z: placed.z, rotation: placed.rotation, color: placed.color });
  res.json({ item: item });
}

async function sell(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var id = Number(req.params.id);
  var it = (await RoomItems.forUnit(me.unit.id)).find(function (i) { return i.id === id; });
  if (!it) return res.status(404).json({ error: 'Тавилга олдсонгүй' });

  var f = furniture.find(it.item);
  var refund = f ? Math.ceil(f.price / 2) : 0;
  await RoomItems.sell(me.unit.id, id, refund);
  res.json({ stars: me.unit.stars + refund });
}

async function album(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);
  res.json(await RoomItems.album(me.unit.id));
}

module.exports = { show, buy, update, sell, album };
