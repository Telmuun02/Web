var { Fees } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'admin/fees' });

async function index(req, res) {
  res.json(await Fees.list());
}

async function update(req, res) {
  if (!['chairman', 'accountant'].includes(req.admin.position)) {
    return res.status(403).json({ error: 'Төлбөрийг СӨХ-ийн дарга эсвэл нягтлан өөрчилнө' });
  }

  var fees = (Array.isArray(req.body.fees) ? req.body.fees : []).map(function (f) {
    return { name: String((f && f.name) || '').trim(), amount: Number(f && f.amount) };
  });
  if (!fees.length || fees.length > 20) return res.status(400).json({ error: 'Төлбөрийн задаргаа 1–20 мөртэй байна' });
  if (fees.some(function (f) { return !f.name || f.name.length > 60; })) return res.status(400).json({ error: 'Мөр бүрийн нэрийг оруулна уу' });
  if (fees.some(function (f) { return !Number.isInteger(f.amount) || f.amount <= 0; })) return res.status(400).json({ error: 'Мөр бүрийн дүнг зөв оруулна уу' });

  await Fees.replace(fees);
  log.info({ by: req.user.id, fees: fees }, 'Сарын төлбөр өөрчиллөө');
  res.json(fees);
}

module.exports = { index, update };
