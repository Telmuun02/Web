/**
 * СӨХ-ийн тохиргоо - /api/admin/settings
 * Хуудас: admin Settings (хураамж, эцсийн өдөр, алданги, автомат үйлдэл)
 * Хадгалах газар: KV (lib/kv.js) — хуудас бүр уншдаг, сард нэг удаа өөрчлөгддөг тул D1 биш KV.
 *
 * show - хадгалсан тохиргоо (байхгүй бол анхдагч)
 *   GET /api/admin/settings
 * update - шалгаад хадгална
 *   PUT /api/admin/settings  { mode, fixedRate, areaRate, due, penalty, auto: { autoInvoice, remind, smsDebt, record } }
 */

var kv = require('../../lib/kv');

var KEY = 'settings';
var DEFAULTS = {
  mode: 'fixed',
  fixedRate: 85000,
  areaRate: 1370,
  due: '25',
  penalty: 0.5,
  auto: { autoInvoice: true, remind: true, smsDebt: true, record: false },
  updatedAt: null,
};
var AUTO_KEYS = Object.keys(DEFAULTS.auto);

function merge(saved) {
  saved = saved || {};
  return Object.assign({}, DEFAULTS, saved, { auto: Object.assign({}, DEFAULTS.auto, saved.auto) });
}

function money(value, max) {
  var n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= max ? n : null;
}

async function show(req, res, next) {
  try {
    res.json(merge(await kv.get(KEY)));
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    var body = req.body || {};
    var fixedRate = money(body.fixedRate, 10000000);
    var areaRate = money(body.areaRate, 100000);
    var penalty = Number(body.penalty);

    if (body.mode !== 'fixed' && body.mode !== 'area') return res.status(400).json({ error: 'Тооцох арга буруу' });
    if (!fixedRate || !areaRate) return res.status(400).json({ error: 'Хураамжийн дүн буруу' });
    if (['20', '25', 'last'].indexOf(body.due) === -1) return res.status(400).json({ error: 'Эцсийн өдөр буруу' });
    if (!(penalty >= 0 && penalty <= 5)) return res.status(400).json({ error: 'Алданги 0–5% байна' });

    var auto = {};
    AUTO_KEYS.forEach(function (k) { auto[k] = Boolean(body.auto && body.auto[k]); });

    var settings = {
      mode: body.mode,
      fixedRate: fixedRate,
      areaRate: areaRate,
      due: body.due,
      penalty: penalty,
      auto: auto,
      updatedAt: new Date().toISOString(),
      updatedBy: req.user ? req.user.name || req.user.id : null,
    };
    await kv.put(KEY, settings);
    res.json(settings);
  } catch (err) {
    next(err);
  }
}

module.exports = { show, update, DEFAULTS };
