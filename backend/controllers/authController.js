var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var { Users, Admins } = require('../db/models');
var log = require('../lib/logger').child({ module: 'auth' });
var { normalizePhone } = require('../lib/verify');

function startSession(res, id, role, level) {
  var token = jwt.sign({ id: id, role: role, level: level }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

async function login(req, res) {
  var login = (req.body.login || '').trim();
  var password = req.body.password;
  var as = req.body.as === 'admin' ? 'admin' : 'user';

  if (!login || !password) return res.status(400).json({ error: 'login болон password хоёрыг заавал оруулна' });

  if (as === 'user') {
    login = normalizePhone(login);
    if (!login) return res.status(400).json({ error: 'Утасны дугаараа зөв оруулна уу (8 оронтой)' });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login)) {
    return res.status(400).json({ error: 'Ажилтан имэйл хаягаараа нэвтэрнэ' });
  }

  var user = await (as === 'admin' ? Admins : Users).findForLogin(login);

  if (as === 'user' && user && !user.password_hash) {
    return res.status(403).json({ error: 'Энэ утсаар бүртгэл идэвхжээгүй байна. "Бүртгүүлэх" дээр дарж утсаа баталгаажуулна уу' });
  }

  var ok = user && user.password_hash && (await bcrypt.compare(password, user.password_hash));
  if (!ok) {
    log.warn({ id: user && user.id, login: login, as: as, ip: req.ip }, 'Нэвтрэлт амжилтгүй');
    return res.status(401).json({ error: 'login эсвэл password буруу байна' });
  }
  if (as === 'admin' && !user.active) {
    log.warn({ id: user.id, as: as, ip: req.ip }, 'Хаагдсан ажилтан нэвтрэх оролдлого');
    return res.status(403).json({ error: 'Таны ажилтны эрх хаагдсан байна' });
  }
  if (as === 'user' && !user.unit_id) {
    log.warn({ id: user.id, as: as, ip: req.ip }, 'Тоотгүй оршин суугч нэвтрэх оролдлого');
    return res.status(403).json({ error: 'Бүртгэл тань үүссэн. СӨХ таныг тоотод тань холбосны дараа нэвтэрнэ' });
  }

  var token = startSession(res, user.id, as, user.level);
  log.info({ id: user.id, as: as, ip: req.ip }, 'Нэвтэрлээ');
  res.json({ token });
}

function logout(req, res) {
  log.info({ id: req.user && req.user.id, as: req.user && req.user.role, ip: req.ip }, 'Гарлаа');
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  res.json({ ok: true });
}

async function me(req, res) {
  var user = await (req.user.role === 'admin' ? Admins : Users).find(req.user.id);
  if (!user) return res.status(401).json({ error: 'Хэрэглэгч олдсонгүй' });
  res.json({ ...user, role: req.user.role });
}

module.exports = { login, logout, me, startSession };
