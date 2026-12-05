/**
 * Notifications - мэдэгдлийн хонх. Тусдаа хүснэгтгүй: байгаа хүснэгтүүдийн үйл явдлыг нэг жагсаалт болгож уншина.
 * Мөр бүр { key, kind, title, detail, at, link }, шинээс нь. Уншаагүй = users/admins.seen_at-аас хойшхи мөр
 * (seen_at хоосон бол бүртгэл үүссэн цагаас).
 *
 * residentFeed(userId, unit) - (дотоод) оршин суугчид: өөрийн/бүх орцны зарлал, санал хураалт, хурал (зарлалгүй шууд эхэлсэн нь),
 *   өөрийн хүсэлтийн төлөв (засварчин томилсон, эхэлсэн, шийдсэн…), өөрийн тоотын нэхэмжлэл
 * adminFeed() - (дотоод) ажилтанд: шинэ хүсэлт, оршин суугч өөрөө төлсөн, өөрөө бүртгүүлсэн утас, оршин суугчийн сэтгэгдэл
 * page(feed, limit, table, id) - (дотоод) сүүлийн limit мөр (1–500) ба уншаагүйн тоо { items, unread, has_more, seen_at }
 *
 * forResident(userId, unit, limit), forAdmin(adminId, limit)
 * markSeen(table, id) - хонхыг нээсэн: seen_at = одоо ('users' | 'admins')
 */

var db = require('..');
var { now } = require('../sql');

function residentFeed(userId, unit) {
  return {
    sql:
      "SELECT 'a' || id AS key, 'announcement' AS kind, title, NULL AS detail, created_at AS at, '/news' AS link FROM announcements WHERE entrance_id IS NULL OR entrance_id = ?" +
      " UNION ALL SELECT 'p' || id, 'poll', title, NULL, created_at, '/news' FROM polls WHERE entrance_id IS NULL OR entrance_id = ?" +
      " UNION ALL SELECT 'm' || id, 'meeting', title, starts_at, created_at, '/meeting' FROM meetings m" +
      "   WHERE (entrance_id IS NULL OR entrance_id = ?) AND NOT EXISTS (SELECT 1 FROM announcements a WHERE a.meeting_id = m.id)" +
      " UNION ALL SELECT 'r' || id, 'request', title, CASE WHEN status = 'open' THEN 'assigned' ELSE status END, updated_at, '/requests' FROM requests" +
      "   WHERE created_by = ? AND (status <> 'open' OR assigned_to IS NOT NULL)" +
      " UNION ALL SELECT 'i' || id, 'invoice', period, amount, created_at, '/pay' FROM invoices WHERE unit_id = ?",
    bindings: [unit.entrance_id, unit.entrance_id, unit.entrance_id, userId, unit.id],
  };
}

function adminFeed() {
  return {
    sql:
      "SELECT 'r' || r.id AS key, 'new_request' AS kind, r.title, u.code AS detail, r.created_at AS at, '/admin/requests' AS link" +
      "   FROM requests r LEFT JOIN units u ON u.id = r.unit_id" +
      " UNION ALL SELECT 'pay' || p.id, 'payment', u.code, p.amount, p.paid_at, '/admin/invoices'" +
      "   FROM payments p JOIN invoices i ON i.id = p.invoice_id JOIN units u ON u.id = i.unit_id WHERE p.recorded_by IS NULL" +
      " UNION ALL SELECT 'u' || id, 'signup', substr(phone, 1, 4) || '-••' || substr(phone, -2), NULL, created_at, '/admin/units'" +
      "   FROM users WHERE unit_id IS NULL AND password_hash IS NOT NULL" +
      " UNION ALL SELECT 'c' || c.id, 'comment', a.title, c.body, c.created_at, '/admin/announcements'" +
      "   FROM announcement_comments c JOIN announcements a ON a.id = c.announcement_id WHERE c.author_type = 'user'",
    bindings: [],
  };
}

async function page(feed, limit, table, id) {
  limit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500);
  var me = await db(table).select('seen_at', 'created_at').where({ id: id }).first();
  var seenAt = me.seen_at || me.created_at;

  var [rows, [count]] = await Promise.all([
    db.raw('SELECT * FROM (' + feed.sql + ') ORDER BY at DESC, key DESC LIMIT ?', feed.bindings.concat(limit + 1)),
    db.raw('SELECT COUNT(*) AS n FROM (' + feed.sql + ') WHERE at > ?', feed.bindings.concat(seenAt)),
  ]);
  return { items: rows.slice(0, limit), unread: Number(count.n), has_more: rows.length > limit, seen_at: seenAt };
}

async function forResident(userId, unit, limit) {
  return page(residentFeed(userId, unit), limit, 'users', userId);
}

async function forAdmin(adminId, limit) {
  return page(adminFeed(), limit, 'admins', adminId);
}

async function markSeen(table, id) {
  return db(table).where({ id: id }).update({ seen_at: now() });
}

module.exports = { forResident, forAdmin, markSeen };
