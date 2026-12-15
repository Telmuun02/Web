var { Announcements } = require('../../db/models');
var actions = require('../../services/actions');
var log = require('../../lib/logger').child({ module: 'admin/announcements' });

async function index(req, res) {
  res.json(await Announcements.list(50));
}

async function store(req, res) {
  res.status(201).json(await actions.createAnnouncement(req.user.id, req.body));
}

async function update(req, res) {
  var title = String(req.body.title || '').trim();
  var body = String(req.body.body || '').trim();
  if (!title) return res.status(400).json({ error: 'Гарчгаа оруулна уу' });
  if (!body) return res.status(400).json({ error: 'Агуулгаа оруулна уу' });
  if (title.length > 150) return res.status(400).json({ error: 'Гарчиг 150 тэмдэгтээс ихгүй' });

  if (!(await Announcements.find(req.params.id))) return res.status(404).json({ error: 'Зарлал олдсонгүй' });
  await Announcements.update(req.params.id, { title: title, body: body });

  log.info({ by: req.user.id, announcementId: Number(req.params.id) }, 'Зарлал засав');
  res.json(await Announcements.find(req.params.id));
}

async function destroy(req, res) {
  var removed = await Announcements.remove(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Зарлал олдсонгүй' });

  log.info({ by: req.user.id, announcementId: Number(req.params.id) }, 'Зарлал устгалаа');
  res.status(204).end();
}

module.exports = { index, store, update, destroy };
