/**
 * Профайл засах - зөвхөн ажилтан. Оршин суугчийн утсыг СӨХ бүртгэдэг (тоот = бүртгэл),
 * нууц үгээ /forgot-password-оор (SMS баталгаажуулалт) солино
 * Хуудас: admin Profile (/admin/profile), super Profile (/super/profile)
 *
 * update - нэр, утас, имэйл, нууц үг солих. Одоогийн нууц үгээр (password) баталгаажуулна
 *   PUT /api/profile - { name, phone, email, password, newPassword? } — newPassword өгвөл (8+ тэмдэгт) нууц үгийг солино
 */

var bcrypt = require('bcryptjs');
var { Users, Admins } = require('../db/models');
var { isDuplicate } = require('../db/errors');
var log = require('../lib/logger').child({ module: 'profile' });

var MIN_PASSWORD = 8;

async function update(req, res, next) {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Утасны дугаараа СӨХ-өөр солиулна уу. Нууц үгээ "Нууц үг солих"-оор солино' });
    }
    var name = String(req.body.name || '').trim();
    var phone = String(req.body.phone || '').trim() || null; 
    var email = String(req.body.email || '').trim().toLowerCase() || null;
    var password = req.body.password;
    var newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword && newPassword.length < MIN_PASSWORD) {
      return res.status(400).json({ error: 'Шинэ нууц үг дор хаяж ' + MIN_PASSWORD + ' тэмдэгт байна' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Мэдээллээ солихын тулд нууц үгээ оруулна уу' });
    }
    if (!name) {
      return res.status(400).json({ error: 'Нэрээ оруулна уу' });
    }
    if (!email) {
      return res.status(400).json({ error: 'Имэйлээ оруулна уу — ажилтан имэйлээр нэвтэрдэг' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Имэйл буруу байна' });
    }

    var Model = req.user.role === 'admin' ? Admins : Users;
    var user = await Model.findWithPassword(req.user.id);

    if (!user) {
      return res.status(401).json({ error: 'Хэрэглэгч олдсонгүй' });
    }

    var ok = user.password_hash && (await bcrypt.compare(password, user.password_hash));
    if (!ok) {
      log.warn({ id: user.id, as: req.user.role, ip: req.ip }, 'Профайл солих: нууц үг буруу');
      return res.status(401).json({ error: 'Нууц үг буруу байна' });
    }

    var changes = { name: name, phone: phone, email: email };
    if (newPassword) changes.password_hash = await bcrypt.hash(newPassword, 10);
    var updated = await Model.update(user.id, changes);

    log.info({
      id: user.id,
      as: req.user.role,
      changed: ['name', 'phone', 'email'].filter(function (k) { return user[k] !== updated[k]; }).concat(newPassword ? ['password'] : []),
    }, 'Профайл шинэчиллээ');

    res.json({ ...updated, role: req.user.role });
  } catch (err) {
    if (isDuplicate(err)) {
      return res.status(409).json({ error: 'Энэ утас эсвэл имэйлийг өөр хэрэглэгч ашиглаж байна' });
    }
    next(err);
  }
}

module.exports = { update };
