/**
 * Төлбөр хүлээн авах данс - /api/admin/bank
 * Хуудас: admin Settings (/admin/settings) — "Банкны данс". Оршин суугч /pay хуудсанд энэ дансаар шилжүүлнэ.
 * СӨХ нэг данстай тул бүх байрных ижил (buildings.bank_name, bank_account, bank_receiver).
 *
 * show - одоогийн данс
 *   GET /api/admin/bank → { bank_name, bank_account, bank_receiver }
 * update - дансыг солино
 *   PUT /api/admin/bank { bank_name, bank_account, bank_receiver } → { bank_name, bank_account, bank_receiver }
 */

var { Buildings } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'admin/bank' });

async function show(req, res, next) {
  try {
    res.json(await Buildings.bank());
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    var data = {
      bank_name: String(req.body.bank_name || '').trim(),
      bank_account: String(req.body.bank_account || '').replace(/\s/g, ''),
      bank_receiver: String(req.body.bank_receiver || '').trim(),
    };
    if (!data.bank_name || !data.bank_receiver) return res.status(400).json({ error: 'Банк, хүлээн авагчийн нэрээ оруулна уу' });
    if (!/^\d{6,20}$/.test(data.bank_account)) return res.status(400).json({ error: 'Дансны дугаар зөвхөн цифр байна' });

    await Buildings.setBank(data);
    log.info({ by: req.user.id, bank: data.bank_name }, 'Төлбөрийн данс солигдлоо');
    res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { show, update };
