/**
 * Мэдэгдэл - /api/admin/notifications
 * Хуудас: admin sidebar-ийн "Мэдэгдэл" (components/Notifications/NotificationBell)
 *
 * index - шинэ хүсэлт, оршин суугчийн төлбөр, шинэ бүртгэл, сэтгэгдэл; уншаагүйн тоо. Ажилтан бүр өөрийн seen_at-тай
 *   GET /api/admin/notifications?limit=20 → { items, unread, has_more, seen_at }
 * seen - хонхыг нээсэн: уншаагүй 0 болно
 *   POST /api/admin/notifications/seen
 */

var { Notifications } = require('../../db/models');

async function index(req, res, next) {
  try {
    res.json(await Notifications.forAdmin(req.user.id, req.query.limit));
  } catch (err) {
    next(err);
  }
}

async function seen(req, res, next) {
  try {
    await Notifications.markSeen('admins', req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { index, seen };
