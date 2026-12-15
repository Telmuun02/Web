var bcrypt = require('bcryptjs');
var { Admins } = require('../db/models');
var { isDuplicate } = require('../db/errors');
var log = require('../lib/logger').child({ module: 'profile' });

var MIN_PASSWORD = 8;

async function update(req, res) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Утасны дугаараа СӨХ-өөр солиулна уу. Нууц үгээ "Нууц үг солих"-оор солино' });
  }
  var name = String(req.body.name || '').trim();
  var phone = String(req.body.phone || '').trim() || null;
  var email = String(req.body.email || '').trim().toLowerCase();
  var password = req.body.password;
  var newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (newPassword && newPassword.length < MIN_PASSWORD) {
    return res.status(400).json({ error: 'Шинэ нууц үг дор хаяж ' + MIN_PASSWORD + ' тэмдэгт байна' });
  }
  if (!password) return res.status(400).json({ error: 'Мэдээллээ солихын тулд нууц үгээ оруулна уу' });
  if (!name) return res.status(400).json({ error: 'Нэрээ оруулна уу' });
  if (!email) return res.status(400).json({ error: 'Имэйлээ оруулна уу — ажилтан имэйлээр нэвтэрдэг' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Имэйл буруу байна' });

  var admin = await Admins.findWithPassword(req.user.id);
  var ok = admin && admin.password_hash && (await bcrypt.compare(password, admin.password_hash));
  if (!ok) {
    log.warn({ id: req.user.id, ip: req.ip }, 'Профайл солих: нууц үг буруу');
    return res.status(401).json({ error: 'Нууц үг буруу байна' });
  }

  var changes = { name: name, phone: phone, email: email };
  if (newPassword) changes.password_hash = await bcrypt.hash(newPassword, 10);
  var updated;
  try {
    updated = await Admins.update(admin.id, changes);
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ error: 'Энэ утас эсвэл имэйлийг өөр хэрэглэгч ашиглаж байна' });
    throw err;
  }

  log.info({
    id: admin.id,
    changed: ['name', 'phone', 'email'].filter(function (k) { return admin[k] !== updated[k]; }).concat(newPassword ? ['password'] : []),
  }, 'Профайл шинэчиллээ');
  res.json({ ...updated, role: req.user.role });
}

module.exports = { update };
