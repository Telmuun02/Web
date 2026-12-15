var { ChatLogs } = require('../../db/models');
var adminChatService = require('../../services/adminChatService');
var time = require('../../lib/time');
var { streamReply } = require('../../lib/chatStream');
var { positionNames } = require('../../lib/labels');
var log = require('../../lib/logger').child({ module: 'admin/chat' });

var MAX_LEN = 1000;

function adminContext(admin) {
  return [
    'Одоо ярьж буй ажилтан: ' + admin.name + ' (' + (positionNames[admin.position] || admin.position) + ')',
    'Өнөөдөр: ' + time.ymd(),
  ].join('\n');
}

async function send(req, res) {
  var text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, MAX_LEN) : '';
  if (!text) return res.status(400).json({ error: 'Мессеж хоосон байна' });
  var history = Array.isArray(req.body.history) ? req.body.history : [];

  var admin = req.admin;
  var reply = await streamReply(
    res,
    function (write) { return adminChatService.reply(text, history, adminContext(admin), admin.id, write); },
    function (err) { log.error({ id: admin.id, err: err }, 'Ажилтны чатбот хариулж чадсангүй'); },
  );
  if (!reply) return;

  await ChatLogs.add('admin', admin.id, text, reply.text, reply.tools).catch(function (err) {
    log.error({ id: admin.id, err: err }, 'Чатын түүх хадгалж чадсангүй');
  });
  log.debug({ id: admin.id, length: text.length, history: history.length }, 'Ажилтны чатбот');
  res.end();
}

module.exports = { send };
