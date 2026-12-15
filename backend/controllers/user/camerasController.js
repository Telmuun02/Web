var cameras = require('../../lib/cameras');

async function index(req, res) {
  res.json({
    epoch: cameras.EPOCH,
    cameras: cameras.list.map(function (c) { return { id: c.id, name: c.name }; }),
  });
}

module.exports = { index };
