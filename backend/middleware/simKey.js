/**
 * Симуляторын түлхүүр — /api/sim/* (simulator/ хавтасны dev хуудас)
 * SIM_KEY тохируулаагүй бол (production-ий анхдагч) замууд байхгүй мэт 404.
 * Тохируулсан бол X-Sim-Key толгой таарах ёстой, үгүй бол 401.
 * Локал: backend/.env-д SIM_KEY=...; Cloud: npx wrangler secret put SIM_KEY
 */

function simKey(req, res, next) {
  var key = process.env.SIM_KEY;
  if (!key) return res.status(404).json({ error: 'Зам олдсонгүй' });
  if (req.get('x-sim-key') !== key) return res.status(401).json({ error: 'Симуляторын түлхүүр буруу' });
  next();
}

module.exports = simKey;
