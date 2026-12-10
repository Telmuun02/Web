/**
 * Push мэдэгдлийн token - /api/push (зөвхөн утасны апп, lib/push.js)
 *
 * save - нэвтэрсэн хэрэглэгчийн төхөөрөмжийн Expo token-ыг хадгална (оршин суугч эсвэл ажилтан)
 *   POST /api/push { token } → 204
 * remove - гарахаас өмнө token-ыг устгана (өөр хүн тэр утсаар нэвтэрвэл өмнөхийн мэдэгдэл ирэхгүй)
 *   DELETE /api/push { token } → 204
 */

var push = require('../lib/push');

async function save(req, res, next) {
  try {
    var token = String((req.body && req.body.token) || '');
    if (!/^ExponentPushToken\[.+\]$/.test(token)) return res.status(400).json({ error: 'Token буруу' });
    await push.save(req.user.role === 'admin' ? 'admin' : 'user', req.user.id, token);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await push.remove(String((req.body && req.body.token) || ''));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { save, remove };
