/**
 * Камер — /api/resident/cameras
 * Хуудас: resident Cameras (/cameras). Камерын жагсаалт lib/cameras.js-д, видео нь R2-д.
 *
 * index - камерууд (R2 key-гүй) + EPOCH
 *   GET /api/resident/cameras → { epoch, cameras: [{ id, name }] }
 * video - mp4-ийг R2-оос дамжуулна. Range ирвэл 206; нэг хариу CHUNK-аас томгүй (тоглуулагч дараагийнхыг өөрөө асууна)
 *   GET /api/resident/cameras/:id/video
 */

var storage = require('../../lib/storage');
var cameras = require('../../lib/cameras');

var CHUNK = 2 * 1024 * 1024;

async function index(req, res) {
  res.json({
    epoch: cameras.EPOCH,
    cameras: cameras.list.map(function (c) { return { id: c.id, name: c.name }; }),
  });
}

async function video(req, res, next) {
  try {
    var cam = cameras.list.find(function (c) { return c.id === req.params.id; });
    var size = cam && (await storage.size(cam.key));
    if (!size) return res.status(404).json({ error: 'Дохио алга' });

    var m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    var start = m && m[1] ? Number(m[1]) : m && m[2] ? Math.max(0, size - Number(m[2])) : 0;
    var end = Math.min(m && m[1] && m[2] ? Number(m[2]) : size - 1, start + CHUNK - 1, size - 1);
    if (start > end) return res.status(416).set('Content-Range', 'bytes */' + size).end();

    var obj = await storage.get(cam.key, { offset: start, length: end - start + 1 });
    res.status(206).set({
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Cache-Control': 'private, max-age=3600',
    });
    res.send(Buffer.from(await new Response(obj.body).arrayBuffer()));
  } catch (err) {
    next(err);
  }
}

module.exports = { index, video };
