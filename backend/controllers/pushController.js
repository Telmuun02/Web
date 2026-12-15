var push = require('../lib/push');

async function save(req, res) {
  var token = String((req.body && req.body.token) || '');
  if (!/^ExponentPushToken\[.+\]$/.test(token)) return res.status(400).json({ error: 'Token буруу' });
  await push.save(req.user.role === 'admin' ? 'admin' : 'user', req.user.id, token);
  res.status(204).end();
}

async function remove(req, res) {
  await push.remove(String((req.body && req.body.token) || ''));
  res.status(204).end();
}

module.exports = { save, remove };
