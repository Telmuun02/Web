/**
 * Мэдэгдэл - /api/resident/notifications
 * Хуудас: оршин суугчийн дээд цэсний хонх (components/Notifications/NotificationBell)
 *
 * index - сүүлийн мэдэгдлүүд, уншаагүйн тоо. Доош гүйлгэхэд frontend limit-ийг 20-оор нэмнэ
 *   GET /api/resident/notifications?limit=20 → { items, unread, has_more, seen_at }
 * seen - хонхыг нээсэн: уншаагүй 0 болно
 *   POST /api/resident/notifications/seen
 */

var { Notifications } = require('../../db/models');
var { currentResident, noUnit } = require('./helpers');

async function index(req, res, next) {
  try {
    var me = await currentResident(req);
    if (!me || !me.unit) return noUnit(req, res);
    res.json(await Notifications.forResident(me.user.id, me.unit, req.query.limit));
  } catch (err) {
    next(err);
  }
}

async function seen(req, res, next) {
  try {
    await Notifications.markSeen('users', req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { index, seen };
