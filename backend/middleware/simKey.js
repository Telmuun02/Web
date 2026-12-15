function simKey(req, res, next) {
  var key = process.env.SIM_KEY;
  if (!key) return res.status(404).json({ error: 'Зам олдсонгүй' });
  if (req.get('x-sim-key') !== key) return res.status(401).json({ error: 'Симуляторын түлхүүр буруу' });
  next();
}

module.exports = simKey;
