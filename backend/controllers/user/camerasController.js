/**
 * Камер — /api/resident/cameras
 * Хуудас: resident Cameras (/cameras). Камерын жагсаалт lib/cameras.js-д, видео нь R2-д.
 *
 * index - камерууд (R2 key-гүй) + EPOCH
 *   GET /api/resident/cameras → { epoch, cameras: [{ id, name }] }
 * Видео (GET /api/resident/cameras/:id/video) Express-ээр биш worker.js → cameraVideo()-оор R2-оос шууд урсна
 */

var cameras = require('../../lib/cameras');

async function index(req, res) {
  res.json({
    epoch: cameras.EPOCH,
    cameras: cameras.list.map(function (c) { return { id: c.id, name: c.name }; }),
  });
}

module.exports = { index };
