var db = require('../../db');
var { Units, Entrances, Invoices } = require('../../db/models');
var { normalizePhone, maskPhone } = require('../../lib/verify');
var { isDuplicate } = require('../../db/errors');
var log = require('../../lib/logger').child({ module: 'admin/units' });

function masked(req, rows) {
  if (req.admin.position === 'chairman') return rows;
  return rows.map(function (r) { return { ...r, phone: maskPhone(r.phone) }; });
}

async function withPhones(unitId, req) {
  var unit = await Units.withResidents(unitId);
  return unit && { ...unit, residents: masked(req, unit.residents) };
}

async function index(req, res) {
  res.json(await Units.list({
    entrance: Number(req.query.entrance) || null,
    q: String(req.query.q || '').trim(),
  }));
}

async function show(req, res) {
  var unit = await withPhones(req.params.id, req);
  if (!unit) return res.status(404).json({ error: 'Тоот олдсонгүй' });
  res.json(unit);
}

async function store(req, res) {
  var number = Number(req.body.entrance);
  var code = String(req.body.code || '').trim();
  var floor = Number(req.body.floor);
  var area = Number(req.body.area_m2);

  if (!Number.isInteger(number) || number < 1) return res.status(400).json({ error: 'Орцны дугаар буруу' });
  if (!new RegExp('^' + number + '-\\d+$').test(code)) return res.status(400).json({ error: 'Тоот орцны дугаараар эхэлнэ: ' + number + '-…' });
  if (!Number.isInteger(floor) || floor < 1) return res.status(400).json({ error: 'Давхар буруу' });
  if (!(area > 0)) return res.status(400).json({ error: 'Талбай буруу' });
  if (await db('units').where({ code: code }).first()) return res.status(409).json({ error: code + ' тоот бүртгэлтэй байна' });

  var entrance = await Entrances.byNumber(number);
  if (!entrance) {
    var building = await db('buildings').select('id').orderBy('id').first();
    entrance = await Entrances.create({ building_id: building.id, number: number });
    log.info({ by: req.user.id, entrance: number }, 'Орц нэмлээ');
  }

  var unit = await Units.create({ entrance_id: entrance.id, code: code, floor: floor, area_m2: area });
  await Invoices.addForUnit(unit.id);
  log.info({ by: req.user.id, unit: code }, 'Тоот нэмлээ');
  res.status(201).json(unit);
}

async function addPhone(req, res) {
  try {
    var unit = await Units.find(req.params.id);
    if (!unit) return res.status(404).json({ error: 'Тоот олдсонгүй' });

    var phone = normalizePhone(req.body.phone);
    if (!phone) return res.status(400).json({ error: 'Утасны дугаар буруу байна (8 оронтой)' });

    var existing = await db('users').select('id', 'unit_id').where({ phone: phone }).first();
    if (existing && existing.unit_id === unit.id) return res.status(409).json({ error: 'Энэ утас энэ тоотод аль хэдийн бүртгэлтэй' });
    if (existing && existing.unit_id) return res.status(409).json({ error: 'Энэ утас өөр тоотод бүртгэлтэй байна' });

    if (existing) {
      await db('users').where({ id: existing.id }).update({ unit_id: unit.id, name: unit.code + ' тоот' });
      log.info({ by: req.user.id, unit: unit.code, userId: existing.id }, 'Өөрөө бүртгүүлсэн утсыг тоотод холболоо');
    } else {
      await db('users').insert({ unit_id: unit.id, phone: phone, name: unit.code + ' тоот' });
      log.info({ by: req.user.id, unit: unit.code }, 'Тоотод утас бүртгэлээ');
    }
    res.status(201).json(await withPhones(unit.id, req));
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ error: 'Энэ утас өөр тоотод бүртгэлтэй байна' });
    throw err;
  }
}

async function importPhones(req, res) {
  var rows = Array.isArray(req.body.rows) ? req.body.rows.slice(0, 2000) : [];
  var [units, users] = await Promise.all([Units.all(), db('users').select('id', 'phone', 'unit_id').whereNotNull('phone')]);
  var unitByCode = new Map(units.map(function (u) { return [u.code, u]; }));
  var userByPhone = new Map(users.map(function (u) { return [u.phone, u]; }));
  var inserts = [], links = [], errors = [], skipped = 0;

  rows.forEach(function (r) {
    var unit = unitByCode.get((String(r.unit).match(/\d+-\d+/) || [])[0]);
    var phone = normalizePhone(r.phone);
    var user = phone && userByPhone.get(phone);
    if (user && unit && user.unit_id === unit.id) return skipped++;
    var error = !unit ? 'Тоот олдсонгүй' : !phone ? 'Утас буруу' : user && user.unit_id ? 'Өөр тоотод бүртгэлтэй' : null;
    if (error) return errors.push({ line: r.line, unit: r.unit, phone: r.phone, error: error });
    var row = { unit_id: unit.id, phone: phone, name: unit.code + ' тоот' };
    (user ? links : inserts).push(user ? { ...row, id: user.id } : row);
    userByPhone.set(phone, { unit_id: unit.id });
  });

  await db.batch([
    db.raw("INSERT INTO users (unit_id, phone, name) SELECT value ->> 'unit_id', value ->> 'phone', value ->> 'name' FROM json_each(?)", [JSON.stringify(inserts)]),
    db.raw("UPDATE users SET unit_id = j.value ->> 'unit_id', name = j.value ->> 'name' FROM json_each(?) j WHERE users.id = j.value ->> 'id'", [JSON.stringify(links)]),
  ]);
  log.info({ by: req.user.id, added: inserts.length, linked: links.length, errors: errors.length }, 'CSV-ээс утас оруулав');
  res.json({ added: inserts.length, linked: links.length, skipped: skipped, errors: errors });
}

async function removePhone(req, res) {
  var removed = await db('users').where({ id: req.params.userId, unit_id: req.params.id }).del();
  if (!removed) return res.status(404).json({ error: 'Утас олдсонгүй' });
  log.info({ by: req.user.id, unitId: Number(req.params.id), userId: Number(req.params.userId) }, 'Тоотоос утас хаслаа');
  res.json(await withPhones(req.params.id, req));
}

async function pending(req, res) {
  var rows = await db('users')
    .select('id', 'phone', 'created_at')
    .whereNull('unit_id')
    .whereNotNull('password_hash')
    .orderBy('created_at', 'desc');
  res.json(masked(req, rows));
}

async function link(req, res) {
  var user = await db('users').select('id', 'phone', 'unit_id').where({ id: req.params.userId }).first();
  if (!user) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' });
  if (user.unit_id) return res.status(409).json({ error: 'Энэ бүртгэл аль хэдийн тоотод холбогдсон байна' });

  var unit = await Units.find(Number(req.body.unitId));
  if (!unit) return res.status(400).json({ error: 'Тоотоо сонгоно уу' });

  var linked = await db('users').where({ id: user.id }).whereNull('unit_id').update({ unit_id: unit.id, name: unit.code + ' тоот' });
  if (!linked) return res.status(409).json({ error: 'Энэ бүртгэлийг өөр ажилтан дөнгөж сая холбосон байна' });
  log.info({ by: req.user.id, userId: user.id, unit: unit.code }, 'Бүртгэлийг тоотод холболоо');
  res.json({ id: user.id, unit: unit.code });
}

async function reject(req, res) {
  var removed = await db('users').where({ id: req.params.userId }).whereNull('unit_id').del();
  if (!removed) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' });
  log.info({ by: req.user.id, userId: Number(req.params.userId) }, 'Холбогдоогүй бүртгэлийг устгалаа');
  res.status(204).end();
}

module.exports = { index, show, store, addPhone, importPhones, removePhone, pending, link, reject };
