var { Recordings } = require('../../db/models');
var storage = require('../../lib/storage');

var TYPE = 'video/webm';

async function index(req, res) {
  res.json({ recordings: await Recordings.recent(50) });
}

async function start(req, res) {
  var key = 'recordings/' + Date.now() + '.webm';
  var uploadId = await storage.begin(key, TYPE);
  var row = await Recordings.create({
    title: (req.body && req.body.title) || 'Хурал',
    admin_id: req.user.id,
    file_key: key,
    upload_id: uploadId,
  });
  res.status(201).json({ id: row.id });
}

async function finish(req, res) {
  var rec = await Recordings.find(req.params.id);
  if (!rec || rec.status !== 'recording') return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
  var file = await storage.finish(rec.file_key, rec.upload_id, req.body.parts || []);
  var recording = await Recordings.update(rec.id, { status: 'ready', size: file.size, duration: Number(req.body.duration) || null, upload_id: null });
  res.json({ recording: recording });
}

async function show(req, res) {
  var rec = await Recordings.find(req.params.id);
  if (!rec || rec.status !== 'ready') return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
  res.json({ recording: { id: rec.id, title: rec.title, size: rec.size, duration: rec.duration, created_at: rec.created_at } });
}

module.exports = { index, start, finish, show };
