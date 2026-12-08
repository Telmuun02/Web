// Role шалгана — auth-ын ДАРАА ажиллана (req.user-ийг auth тавьдаг)
// Жишээ: router.use('/admin', auth, requireRole('admin'), adminRoutes)
// level өгвөл түвшинг нь ч шалгана: requireRole('admin', 'super') — зөвхөн супер админ,
// requireRole('admin', 'admin') — зөвхөн энгийн ажилтан. level-гүй хуучин token-ыг 'admin' гэж үзнэ
// Laravel-ийн ->middleware('role:admin')-тай адил санаа

var log = require('../lib/logger').child({ module: 'requireRole' });

function requireRole(role, level) {
  return function (req, res, next) {
    if (req.user.role !== role || (level && (req.user.level || 'admin') !== level)) {
      log.warn({ id: req.user.id, as: req.user.role, userLevel: req.user.level, need: role, needLevel: level, url: req.originalUrl, ip: req.ip }, 'Эрхгүй хандалт');
      return res.status(403).json({ error: 'Эрх хүрэхгүй байна' });
    }
    next();
  };
}

module.exports = requireRole;
