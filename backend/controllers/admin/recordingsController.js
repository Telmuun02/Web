/**
 * Хурлын бичлэг - /api/admin/recordings (index, show, file нь /api/resident/recordings-д ч бас — зөвхөн үзэх)
 * Хуудас: admin Meeting (/admin/meeting) — хөтлөгчийн "Бичих" товч (frontend hooks/useMeetingRecorder.js)
 * Видео файл нь R2-д (lib/storage.js, local дээр backend/.data/files/), мэдээлэл нь recordings хүснэгтэд.
 *
 * index - бэлэн бичлэгүүд, шинээс нь
 *   GET /api/admin/recordings → { recordings }
 * start - бичлэг эхлүүлнэ: мөр үүсгээд R2-д хэсэгчилсэн файл нээнэ
 *   POST /api/admin/recordings { title } → { id }
 * part - нэг хэсэг (биенд шууд видео байт, application/octet-stream)
 *   PUT /api/admin/recordings/:id/parts/:n → { partNumber, etag }
 * finish - хэсгүүдийг нийлүүлж бэлэн болгоно
 *   POST /api/admin/recordings/:id/finish { parts: [{ partNumber, etag }], duration } → { recording }
 * show - нэг бичлэгийн мэдээлэл
 *   GET /api/admin/recordings/:id → { recording }
 * file - видеог R2-оос уншиж дамжуулна. Range толгой (bytes=a-b) ирвэл зөвхөн тэр хэсгийг 206-аар — тоглуулагч гүйлгэж чадна
 *   GET /api/admin/recordings/:id/file
 *
 * readBody(req) - (дотоод) хүсэлтийн биеийг Buffer болгоно (MAX_PART-аас том бол алдаа)
 */

var { Recordings } = require('../../db/models');
var storage = require('../../lib/storage');

var TYPE = 'video/webm';
var MAX_PART = 20 * 1024 * 1024;

async function readBody(req) {
  var chunks = [];
  var size = 0;
  for await (var chunk of req) {
    size += chunk.length;
    if (size > MAX_PART) throw Object.assign(new Error('Хэсэг хэт том'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function index(req, res, next) {
  try {
    res.json({ recordings: await Recordings.recent(50) });
  } catch (err) {
    next(err);
  }
}

async function start(req, res, next) {
  try {
    var key = 'recordings/' + Date.now() + '.webm';
    var uploadId = await storage.begin(key, TYPE);
    var row = await Recordings.create({
      title: (req.body && req.body.title) || 'Хурал',
      admin_id: req.user.id,
      file_key: key,
      upload_id: uploadId,
    });
    res.status(201).json({ id: row.id });
  } catch (err) {
    next(err);
  }
}

async function part(req, res, next) {
  try {
    var rec = await Recordings.find(req.params.id);
    if (!rec || rec.status !== 'recording') return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
    var body = await readBody(req);
    if (!body.length) return res.status(400).json({ error: 'Хоосон хэсэг' });
    var done = await storage.part(rec.file_key, rec.upload_id, Number(req.params.n), body);
    await Recordings.update(rec.id, { size: rec.size + body.length });
    res.json({ partNumber: done.partNumber, etag: done.etag });
  } catch (err) {
    next(err);
  }
}

async function finish(req, res, next) {
  try {
    var rec = await Recordings.find(req.params.id);
    if (!rec || rec.status !== 'recording') return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
    await storage.finish(rec.file_key, rec.upload_id, req.body.parts || []);
    var recording = await Recordings.update(rec.id, { status: 'ready', duration: Number(req.body.duration) || null, upload_id: null });
    res.json({ recording: recording });
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    var rec = await Recordings.find(req.params.id);
    if (!rec || rec.status !== 'ready') return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
    res.json({ recording: { id: rec.id, title: rec.title, size: rec.size, duration: rec.duration, created_at: rec.created_at } });
  } catch (err) {
    next(err);
  }
}

async function file(req, res, next) {
  try {
    var rec = await Recordings.find(req.params.id);
    if (!rec || rec.status !== 'ready' || !rec.size) return res.status(404).json({ error: 'Бичлэг олдсонгүй' });

    var m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    var start = m && m[1] ? Number(m[1]) : m && m[2] ? Math.max(0, rec.size - Number(m[2])) : 0;
    var end = m && m[1] && m[2] ? Math.min(Number(m[2]), rec.size - 1) : rec.size - 1;
    if (start > end) return res.status(416).set('Content-Range', 'bytes */' + rec.size).end();

    var obj = await storage.get(rec.file_key, m ? { offset: start, length: end - start + 1 } : undefined);
    if (!obj) return res.status(404).json({ error: 'Бичлэг олдсонгүй' });
    res.set({ 'Content-Type': TYPE, 'Accept-Ranges': 'bytes' });
    if (m) res.status(206).set('Content-Range', 'bytes ' + start + '-' + end + '/' + rec.size);
    res.send(Buffer.from(await new Response(obj.body).arrayBuffer()));
  } catch (err) {
    next(err);
  }
}

module.exports = { index, start, part, finish, show, file };
