var { Announcements, Comments } = require('../db/models');
var { currentResident } = require('./user/helpers');
var log = require('../lib/logger').child({ module: 'comments' });

var MAX_LEN = 1000;
var NOT_FOUND = { error: 'Зарлал олдсонгүй' };

async function canSee(req, announcement) {
  if (!announcement) return false;
  if (req.user.role === 'admin') return true;
  if (announcement.entrance_id == null) return true;
  var me = await currentResident(req);
  return Boolean(me && me.unit) && me.unit.entrance_id === announcement.entrance_id;
}
 
// 
async function index(req, res) {
  var announcement = await Announcements.find(Number(req.params.id));
  if (!(await canSee(req, announcement))) return res.status(404).json(NOT_FOUND);
  res.json(await Comments.list(announcement.id));
}

async function store(req, res) {
  var announcement = await Announcements.find(Number(req.params.id));
  if (!(await canSee(req, announcement))) return res.status(404).json(NOT_FOUND);

  var text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, MAX_LEN) : '';
  if (!text) return res.status(400).json({ error: 'Сэтгэгдэл хоосон байна' });

  var comment = await Comments.create(announcement.id, req.user.role, req.user.id, text);
  log.info({ role: req.user.role, id: req.user.id, announcementId: announcement.id }, 'Сэтгэгдэл бичлээ');
  res.status(201).json(comment);
}

module.exports = { index, store };
