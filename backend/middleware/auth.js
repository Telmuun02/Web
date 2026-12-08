// Нэвтэрсэн эсэхийг шалгах authentication middleware. 
// Энэ нь Express.js-ийн middleware функц бөгөөд HTTP хүсэлтүүдийг шалгаж, хэрэглэгчийн токен хүчинтэй эсэхийг 
// баталгаажуулдаг. Хэрэв токен хүчинтэй бол хэрэглэгчийн мэдээллийг `req.user` 
// руу оруулж, дараагийн middleware рүү шилжүүлнэ. 
// Хэрэв токен байхгүй эсвэл хүчинтэй бус бол 401 Unauthorized хариу илгээнэ.
// Ажилтан бол DB-ээс шалгана: хаагдсан (active = 0) бол 401 — "Хаах" тэр даруй үйлчилнэ; level-ийг token биш DB-ээс авна.
// Үлдсэн хүсэлтийг logger.context дотор ажиллуулна — энэ хүсэлтийн лог тэр ажилтанд хамаарна (logs.admin_id)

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
    req.user.level = admin.level;
  } catch (err) {
    return next(err);
  }
  logger.context.run({ adminId: req.user.id }, next);
}

module.exports = auth;
