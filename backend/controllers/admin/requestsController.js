var { Requests } = require('../../db/models');
var actions = require('../../services/actions');

function mask(row, chairman) {
  if (!row.anonymous || chairman) return { ...row, anonymous: Boolean(row.anonymous) };
  return { ...row, anonymous: true, created_by: null, created_by_name: null };
}

async function index(req, res) {
  var stage = Requests.stages.includes(req.query.stage) ? req.query.stage : 'open';
  var period = /^\d{4}-\d{2}-01$/.test(req.query.period) ? req.query.period : null;

  var limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  var offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

  var rows = await Requests.list({ stage: period ? null : stage, period: period, limit: limit + 1, offset: offset });
  var chairman = req.admin.position === 'chairman';
  var hasMore = rows.length > limit;

  res.json({
    rows: rows.slice(0, limit).map(function (r) { return mask(r, chairman); }),
    has_more: hasMore,
    next_offset: hasMore ? offset + limit : null,
  });
}

async function counts(req, res) {
  res.json(await Requests.stageCounts());
}

async function update(req, res) {
  var { updated } = await actions.updateRequest(req.user.id, req.params.id, req.body);
  res.json(mask({ ...updated, stage: Requests.stageOf(updated) }, req.admin.position === 'chairman'));
}

module.exports = { index, counts, update };
