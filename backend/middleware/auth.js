var jwt = require('jsonwebtoken');
var { Admins } = require('../db/models');
var logger = require('../lib/logger');
var log = logger.child({ module: 'auth' });

async function auth(req, res, next) {
  var header = req.headers.authorization || '';
  var token = req.cookies.token || (header.startsWith('Bearer ') ? header.slice(7) : null);

  if (!token) {
    log.debug({ url: req.originalUrl, ip: req.ip }, 'Token байхгүй');
    return res.status(401).json({ error: 'Нэвтрээгүй байна' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    log.debug({ url: req.originalUrl, ip: req.ip, reason: err.message }, 'Token хүчингүй');
    return res.status(401).json({ error: 'Нэвтрэх хугацаа дууссан, дахин нэвтэрнэ үү' });
  }

  if (req.user.role !== 'admin') return next();

  try {
    var admin = await Admins.find(req.user.id);
    if (!admin || !admin.active) {
      log.warn({ id: req.user.id, as: admin ? 'admin' : undefined, url: req.originalUrl, ip: req.ip }, 'Хаагдсан ажилтны token');
      return res.status(401).json({ error: 'Таны ажилтны эрх хаагдсан байна' });
    }
    req.admin = admin;
    req.user.level = admin.level;
  } catch (err) {
    return next(err);
  }
  logger.context.run({ adminId: req.user.id }, next);
}

module.exports = auth;
