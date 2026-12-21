var { Announcements, Polls, Comments } = require('../db/models');
var { currentResident } = require('./user/helpers');
var log = require('../lib/logger').child({ module: 'comments' });

var MAX_LEN = 1000;
var targets = {
  announcement: { model: Announcements, missing: 'Зарлал олдсонгүй' },
  poll: { model: Polls, missing: 'Санал хураалт олдсонгүй' },
};

async function canSee(req, target) {
  if (!target) return false;
  if (req.user.role === 'admin') return true;
  if (target.entrance_id == null) return true;
  var me = await currentResident(req);
  return Boolean(me && me.unit) && me.unit.entrance_id === target.entrance_id;
}

function commentsOn(kind) {
  var { model, missing } = targets[kind];

  async function index(req, res) {
    var target = await model.find(Number(req.params.id));
    if (!(await canSee(req, target))) return res.status(404).json({ error: missing });
    res.json(await Comments.list(kind, target.id));
  }

  async function store(req, res) {
    var target = await model.find(Number(req.params.id));
    if (!(await canSee(req, target))) return res.status(404).json({ error: missing });

    var text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, MAX_LEN) : '';
    if (!text) return res.status(400).json({ error: 'Сэтгэгдэл хоосон байна' });

    var comment = await Comments.create(kind, target.id, req.user.role, req.user.id, text);
    log.info({ role: req.user.role, id: req.user.id, kind: kind, targetId: target.id }, 'Сэтгэгдэл бичлээ');
    res.status(201).json(comment);
  }

  return { index, store };
}

module.exports = { announcements: commentsOn('announcement'), polls: commentsOn('poll') };
