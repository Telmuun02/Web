var { Buildings } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'admin/bank' });

async function show(req, res) {
  res.json(await Buildings.bank());
}

async function update(req, res) {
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
}

module.exports = { show, update };
