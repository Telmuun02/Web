var { ChatLogs } = require('../../db/models');
var { currentResident, noUnit } = require('./helpers');
var chatService = require('../../services/chatService');
var time = require('../../lib/time');
var { streamReply } = require('../../lib/chatStream');
var log = require('../../lib/logger').child({ module: 'user/chat' });

var MAX_LEN = 1000;

function residentContext(me) {
  return [
    'Нэр: ' + me.user.name,
    'Тоот: ' + me.unit.code + ', ' + me.unit.entrance + '-р орц, ' + me.unit.floor + '-р давхар',
    'Өнөөдөр: ' + time.ymd(),
  ].join('\n');
}

async function send(req, res) {
  var text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, MAX_LEN) : '';
  if (!text) return res.status(400).json({ error: 'Мессеж хоосон байна' });

  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var reply = await streamReply(
    res,
    function (write) { return chatService.reply(text, residentContext(me), me, write); },
    function (err) { log.error({ id: me.user.id, err: err }, 'Чатбот хариулж чадсангүй'); },
  );
  if (!reply) return;

  await ChatLogs.add('resident', me.user.id, text, reply.text, reply.tools).catch(function (err) {
    log.error({ id: me.user.id, err: err }, 'Чатын түүх хадгалж чадсангүй');
  });
  log.debug({ id: me.user.id, unit: me.unit.code, length: text.length }, 'Чатбот');
  res.end();
}

module.exports = { send };
