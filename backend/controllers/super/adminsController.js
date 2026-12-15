var { Admins } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'super' });

async function index(req, res) {
  res.json(await Admins.team(req.user.id));
}

async function update(req, res) {
  var id = Number(req.params.id);
  if (typeof req.body.active !== 'boolean') {
    return res.status(400).json({ error: 'active нь true эсвэл false байна' });
  }
  var target = await Admins.find(id);
  if (!target || target.super_id !== req.user.id) {
    return res.status(404).json({ error: 'Ажилтан олдсонгүй' });
  }

  var admin = await Admins.update(id, { active: req.body.active ? 1 : 0 });
  log.info({ by: req.user.id, target: id, active: req.body.active }, 'Ажилтны бүртгэл өөрчиллөө');
  res.json(admin);
}

module.exports = { index, update };
