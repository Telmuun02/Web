/**
 * Ажилтны чатбот - /api/admin/chat
 * Хуудас: ажилтны бүх хуудсан дээрх чатбот цонх (ChatWidget)
 *
 * send - мессеж илгээж ботын хариу авна (services/adminChatService)
 *   POST /api/admin/chat - { text, history? } → хариултын текст, бичигдэх тусам хэсэг хэсгээр (энгийн текст stream).
 *   Content-Type нь text/event-stream — text/plain-ийг Cloudflare шахаж (gzip) бүтнээр нь нэг дор илгээдэг
 *   Эхлэхээс өмнө алдаа гарвал 503 { error }; дундуур тасарвал текстийн төгсгөлд тайлбар нэмнэ
 *   history: сүүлийн мессежүүд [{ from: 'user' | 'bot', text }] — "тэр тоот" гэх мэт үргэлжлүүлсэн асуултад
 *   Асуулт, хариулт, дуудсан функцүүдийг chat_logs-д хадгална (ChatLogs)
 *
 * adminContext(admin) - (дотоод) ботод өгөх ажилтны үндсэн мэдээлэл
 */

var { Admins, ChatLogs } = require('../../db/models');
var adminChatService = require('../../services/adminChatService');
var time = require('../../lib/time');
var log = require('../../lib/logger').child({ module: 'admin/chat' });

var MAX_LEN = 1000;
var positionLabel = { chairman: 'Дарга', accountant: 'Нягтлан', technician: 'Засварчин', staff: 'Ажилтан' };

function adminContext(admin) {
  return [
    'Одоо ярьж буй ажилтан: ' + admin.name + ' (' + (positionLabel[admin.position] || admin.position) + ')',
    'Өнөөдөр: ' + time.ymd(),
  ].join('\n');
}

async function send(req, res, next) {
  try {
    var text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, MAX_LEN) : '';
    if (!text) return res.status(400).json({ error: 'Мессеж хоосон байна' });
    var history = Array.isArray(req.body.history) ? req.body.history : [];

    var admin = await Admins.find(req.user.id);
    if (!admin) return res.status(401).json({ error: 'Нэвтрээгүй байна' });

    var started = false;
    var write = function (chunk) {
      if (!started) res.status(200).set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' });
      started = true;
      res.write(chunk);
    };

    var reply;
    try {
      reply = await adminChatService.reply(text, history, adminContext(admin), admin.id, write);
    } catch (err) {
      log.error({ id: admin.id, err: err }, 'Ажилтны чатбот хариулж чадсангүй');
      if (!started) return res.status(503).json({ error: 'Туслах түр ажиллахгүй байна. Дараа дахин оролдоно уу' });
      return res.end('\n\n(Хариулт тасарлаа. Дахин оролдоно уу)');
    }

    await ChatLogs.add('admin', admin.id, text, reply.text, reply.tools).catch(function (err) {
      log.error({ id: admin.id, err: err }, 'Чатын түүх хадгалж чадсангүй');
    });
    log.debug({ id: admin.id, length: text.length, history: history.length }, 'Ажилтны чатбот');
    res.end();
  } catch (err) {
    next(err);
  }
}

module.exports = { send };
