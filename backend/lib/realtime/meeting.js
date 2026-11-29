/**
 * Онлайн хурлын зохицуулалт. Дуу, дүрс Cloudflare SFU-ээр дамжина (controllers/sfuController.js proxy). Энд зөвхөн хэн хуралд байгаа,
 * хэн SFU-д ямар track нийтэлснийг хадгалж, хуралд байгаа бүх хүнд түгээнэ. Хурлын чатыг chat_messages-д ('meeting:<хугацаа>' өрөө) хадгална.
 * node.js ба durable.js хоёулаа ашиглана. hub: { sockets(), info(ws), set(ws, patch) } — холболтууд ба тэдгээрийн
 * { id, role, userId, name, unit, entrance, host, joined, session, tracks } (host-д мөн title, room).
 * Хурал бүх байрных (entrance = null) эсвэл нэг орцных. Орцны хурлыг зөвхөн тэр орцны оршин суугчид харж, нэгдэнэ.
 *
 * Мессежүүд (client → сервер):
 *   { type: 'status' }                — одоо явагдаж буй хурал: { type: 'live', meeting: { title, entrance } | null }
 *   { type: 'host', title, entrance } — ажилтан хурал нээнэ (нэг л host). Өөр host байвал { type: 'meeting', busy: true }.
 *                                       Харах эрхтэй бүх хүнд { type: 'live', meeting } илгээнэ
 *   { type: 'join' }                  — оршин суугч орно. Хурал алга бол { type: 'meeting', open: false }, байвал { type: 'meeting', open: true, title }
 *                                       Host ба орсон хүнд { type: 'chat-history', messages, me: { type, id, name, unit } } илгээнэ
 *   { type: 'publish', session, tracks } — SFU-д нийтэлсэн session ба асаалттай track-ууд. Хуралд байгаа бүгдэд
 *                                       { type: 'tracks', list: [{ id, name, unit, host, session, tracks }] } илгээнэ
 *   { type: 'chat', body }            — хурлын чатад бичнэ: хадгалаад бүгдэд { type: 'chat', message } илгээнэ
 *   { type: 'leave' }                 — гарна. Host гарвал оролцогчдод { type: 'ended' }, бүгдэд { type: 'live', meeting: null };
 *                                       оролцогч гарвал бусдад шинэ { type: 'tracks', list }
 *
 * handle(ws, msg, hub) - нэг мессежийг боловсруулна
 * leave(ws, hub) - хурлаас гаргана (холболт тасрахад ч дуудна)
 */

var messages = require('../../db/models/messages');
var log = require('../logger').child({ module: 'meeting' });

function send(ws, msg) {
  try {
    ws.send(JSON.stringify(msg));
  } catch (err) {
    return;
  }
}

function findHost(hub) {
  return hub.sockets().find(function (s) { return hub.info(s).host; });
}

function members(hub) {
  return hub.sockets().filter(function (s) { return hub.info(s).host || hub.info(s).joined; });
}

function liveFor(me, hub) {
  var host = findHost(hub);
  if (!host) return null;
  var h = hub.info(host);
  if (me.role !== 'admin' && h.entrance != null && h.entrance !== me.entrance) return null;
  return { title: h.title, entrance: h.entrance };
}

function announce(hub) {
  hub.sockets().forEach(function (s) {
    if (!hub.info(s).host) send(s, { type: 'live', meeting: liveFor(hub.info(s), hub) });
  });
}

function shareTracks(hub) {
  var list = members(hub)
    .map(function (s) { return hub.info(s); })
    .filter(function (i) { return i.session; })
    .map(function (i) { return { id: i.id, name: i.name, unit: i.unit, host: !!i.host, session: i.session, tracks: i.tracks }; });
  members(hub).forEach(function (s) { send(s, { type: 'tracks', list: list }); });
}

async function history(ws, room, me) {
  var list = await messages.list(room, null, 100);
  send(ws, { type: 'chat-history', messages: list, me: { type: me.role, id: me.userId, name: me.name, unit: me.unit } });
}

async function chat(room, me, body, hub) {
  var message = await messages.create(room, me.role, me.userId, body);
  members(hub).forEach(function (s) { send(s, { type: 'chat', message: message }); });
}

function leave(ws, hub) {
  var me = hub.info(ws);
  var out = { host: false, joined: false, session: null, tracks: null };
  if (me.host) {
    hub.set(ws, out);
    members(hub).forEach(function (s) {
      hub.set(s, out);
      send(s, { type: 'ended' });
    });
    return announce(hub);
  }
  if (!me.joined) return;
  hub.set(ws, out);
  shareTracks(hub);
}

function handle(ws, msg, hub) {
  var me = hub.info(ws);
  var host = findHost(hub);
  var done = function (promise) {
    promise.catch(function (err) { log.error({ err: err, type: msg.type }, 'Хурлын мессеж амжилтгүй'); });
  };

  if (msg.type === 'status') return send(ws, { type: 'live', meeting: liveFor(me, hub) });

  if (msg.type === 'host' && me.role === 'admin') {
    if (host && hub.info(host).id !== me.id) return send(ws, { type: 'meeting', busy: true });
    var room = me.host ? me.room : 'meeting:' + Date.now();
    hub.set(ws, {
      host: true,
      room: room,
      title: String(msg.title || 'Хурал').slice(0, 100),
      entrance: Number(msg.entrance) || null,
    });
    announce(hub);
    return done(history(ws, room, me));
  }

  if (msg.type === 'join') {
    var live = liveFor(me, hub);
    if (!live) return send(ws, { type: 'meeting', open: false });
    hub.set(ws, { joined: true });
    send(ws, { type: 'meeting', open: true, title: live.title });
    return done(history(ws, hub.info(host).room, me));
  }

  if (msg.type === 'publish' && (me.host || me.joined)) {
    hub.set(ws, { session: String(msg.session), tracks: [].concat(msg.tracks).slice(0, 2).map(String) });
    return shareTracks(hub);
  }

  if (msg.type === 'chat' && (me.host || me.joined)) {
    var body = String(msg.body || '').trim().slice(0, 1000);
    if (body) done(chat(hub.info(host).room, me, body, hub));
    return;
  }

  if (msg.type === 'leave') leave(ws, hub);
}

module.exports = { handle, leave };
