/**
 * Супер админ: ажилтнууд - /api/super/admins
 * Хуудас: super Admins (/super/staff), super Audit (шүүлтүүрийн нэрс)
 * Супер админ зөвхөн өөрт харьяалагдах (admins.super_id) ажилтнуудаа харж, хаана
 *
 * index - өөрийн ажилтнууд (хаагдсан нь ч), нэрээр
 *   GET /api/super/admins
 * update - өөрийн ажилтны бүртгэлийг хаах/сэргээх. Бусад супер админы ажилтан, супер админ → 404
 *   PATCH /api/super/admins/:id - { active: true | false }
 */

var { Admins } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'super' });

async function index(req, res, next) {
  try {
    res.json(await Admins.team(req.user.id));
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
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
  } catch (err) {
    next(err);
  }
}

module.exports = { index, update };
