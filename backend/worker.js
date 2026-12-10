/**
 * Cloudflare Workers-ийн эхлэлийн цэг — компьютер дээрх bin/www-ийн оронд ажиллана.
 * Express app-ыг өөрчлөлтгүйгээр node:http серверт залгаж, Cloudflare-ийн хүсэлтийг түүн рүү дамжуулна.
 *   /api/realtime → WebSocket: хүнийг таньж Durable Object (RealtimeHub) руу дамжуулна
 *   /api/*        → энэ Worker (Express). GET биш хүсэлтийн дараа hub-д kick() — шинэ өөрчлөлтийг шууд илгээнэ
 *   бусад бүх зам → frontend/dist (wrangler.jsonc → assets), Worker ажиллахгүй
 *
 * hub() - (дотоод) бүх хүнд ганц RealtimeHub ('hub' нэртэй)
 * connectRealtime(request) - (дотоод) token шалгаад холболтыг hub руу өгнө, буруу бол 4001-ээр хаана
 * downloadApk() - (дотоод) /api/app.apk → R2-аас Android апп (sukh-hub.apk)-ыг шууд урсгана
 * media(request, pathname) - (дотоод) видео файлуудыг Express-ээр биш R2-оос шууд урсгана (бусад зам бол null):
 *   /api/resident/cameras/:id/video (lib/cameras.js), /api/{admin|resident}/recordings/:id/file (бэлэн бичлэг).
 *   admin зам — ажилтан, resident зам — оршин суугч. Token: Authorization: Bearer (mobile), cookie эсвэл ?token=.
 *   Express-ээр дамжуулбал файлыг санах ойд уншдаг тул
 *   production-д Worker-ийн CPU хязгаараас хэтэрч видео гардаггүй байсан
 * video(key, type, request) - (дотоод) R2 объектыг Range толгойгоор нь (206) эсвэл бүтнээр (200) урсгана, байхгүй бол 404
 * recordPart(request, pathname) - (дотоод) PUT /api/admin/recordings/:id/parts/:n — хурлын бичлэгийн нэг хэсгийг (бие нь видео байт)
 *   Express-ээр биш R2 руу шууд урсгана → { partNumber, etag } (бусад зам бол null). Зөвхөн бичлэгийг эхлүүлсэн ажилтан
 * saveLogs() - (дотоод) logger-ийн дараалсан мөрүүдийг logs хүснэгтэд бичнэ. Хүсэлт, cron бүрийн дараа ctx.waitUntil-ээр
 *   (хариуг удаашруулахгүй). Алдаа гарвал зөвхөн console-д — logger-оор бичвэл дахин дараалалд орно
 * fetch(request, env, ctx) - Cloudflare-ийн хүсэлт бүр эндээс эхэлнэ
 * scheduled(event, env, ctx) - cron (wrangler.jsonc → triggers):
 *   өдөр бүр 00:05 (Монгол, DAILY) энэ сарын нэхэмжлэл үүсээгүй бол үүсгэнэ (Invoices.ensureMonth),
 *   жилийн сүүлд бүх айлын өрөөг альбомд хадгална. GET биш хүсэлт, cron-ий дараа push мэдэгдэл (lib/push.js)
 */

import http from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import Client_D1 from './db/clients/d1.js';
import storage from './lib/storage.js';
import { tokenFrom, identify } from './lib/realtime/identify.js';
import push from './lib/push.js';
import cameras from './lib/cameras.js';
import Recordings from './db/models/recordings.js';
import RoomItems from './db/models/roomItems.js';
import Invoices from './db/models/invoices.js';
import Logs from './db/models/logs.js';
import log from './lib/logger.js';
import app from './app.js';

export { RealtimeHub } from './lib/realtime/durable.js';

var PORT = 3000;
var DAILY = '5 16 * * *';
var MEDIA = /^\/api\/(?:resident\/cameras\/([\w-]+)\/video|(admin|resident)\/recordings\/(\d+)\/file)$/;
var PART = /^\/api\/admin\/recordings\/(\d+)\/parts\/(\d+)$/;
var MAX_PART = 20 * 1024 * 1024;

Client_D1.use(env.DB);
storage.use(env.FILES);

function hub() {
  return env.REALTIME.get(env.REALTIME.idFromName('hub'));
}

async function connectRealtime(request) {
  if (request.headers.get('Upgrade') !== 'websocket') {
    return new Response('WebSocket хүлээж байна', { status: 426 });
  }

  var client = await identify(tokenFrom(request.headers.get('Cookie'), request.url));
  if (!client) {
    var [browser, server] = Object.values(new WebSocketPair());
    server.accept();
    server.close(4001, 'unauthorized');
    return new Response(null, { status: 101, webSocket: browser });
  }

  var headers = new Headers(request.headers);
  headers.set('x-realtime-client', encodeURIComponent(JSON.stringify(client)));
  return hub().fetch(new Request(request.url, { headers: headers }));
}

async function downloadApk() {
  var apk = await env.FILES.get('sukh-hub.apk');
  if (!apk) return new Response('APK олдсонгүй', { status: 404 });
  return new Response(apk.body, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="sukh-hub.apk"',
      'Content-Length': String(apk.size),
    },
  });
}

async function video(key, type, request) {
  var obj;
  try {
    obj = key && (await env.FILES.get(key, { range: request.headers }));
  } catch (err) {
    var head = await env.FILES.head(key);
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + (head ? head.size : 0) } });
  }
  if (!obj) return Response.json({ error: 'Файл олдсонгүй' }, { status: 404 });

  var headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' };
  if (!request.headers.has('Range') || !obj.range) {
    return new Response(obj.body, { headers: { ...headers, 'Content-Length': String(obj.size) } });
  }
  var offset = obj.range.suffix !== undefined ? obj.size - obj.range.suffix : obj.range.offset || 0;
  var length = obj.range.length !== undefined ? obj.range.length : obj.size - offset;
  return new Response(obj.body, {
    status: 206,
    headers: { ...headers, 'Content-Length': String(length), 'Content-Range': 'bytes ' + offset + '-' + (offset + length - 1) + '/' + obj.size },
  });
}

async function media(request, pathname) {
  var m = MEDIA.exec(pathname);
  if (!m || request.method !== 'GET') return null;
  var side = m[1] ? 'resident' : m[2];
  var bearer = /^Bearer (.+)$/.exec(request.headers.get('Authorization') || '');
  var client = await identify(bearer ? bearer[1] : tokenFrom(request.headers.get('Cookie'), request.url));
  if (!client || client.role !== (side === 'admin' ? 'admin' : 'user')) return Response.json({ error: 'Нэвтрээгүй байна' }, { status: 401 });

  if (m[1]) {
    var cam = cameras.list.find(function (c) { return c.id === m[1]; });
    return video(cam && cam.key, 'video/mp4', request);
  }
  var rec = await Recordings.find(m[3]);
  return video(rec && rec.status === 'ready' && rec.file_key, 'video/webm', request);
}

async function recordPart(request, pathname) {
  var m = PART.exec(pathname);
  if (!m || request.method !== 'PUT') return null;
  var client = await identify(tokenFrom(request.headers.get('Cookie'), request.url));
  if (!client || client.role !== 'admin') return Response.json({ error: 'Нэвтрээгүй байна' }, { status: 401 });

  var rec = await Recordings.find(m[1]);
  if (!rec || rec.status !== 'recording' || rec.admin_id !== client.userId) return Response.json({ error: 'Бичлэг олдсонгүй' }, { status: 404 });
  var size = Number(request.headers.get('Content-Length'));
  if (!size || size > MAX_PART) return Response.json({ error: 'Хэсгийн хэмжээ буруу байна' }, { status: 400 });

  try {
    var done = await storage.part(rec.file_key, rec.upload_id, Number(m[2]), request.body);
    return Response.json({ partNumber: done.partNumber, etag: done.etag });
  } catch (err) {
    log.error({ err: err, recording: rec.id, part: Number(m[2]), size: size }, 'Бичлэгийн хэсэг хадгалагдсангүй');
    return Response.json({ error: 'Видео серверт хадгалагдсангүй' }, { status: 500 });
  }
}

async function saveLogs() {
  try {
    await Logs.save(log.drain());
  } catch (err) {
    console.error('Лог DB-д бичиж чадсангүй', err.message);
  }
}

http.createServer(app).listen(PORT);
var express = httpServerHandler({ port: PORT });

export default {
  async fetch(request, env, ctx) {
    var pathname = new URL(request.url).pathname;
    if (pathname === '/api/realtime') return connectRealtime(request);
    if (pathname === '/api/app.apk') return downloadApk();
    var file = await media(request, pathname);
    if (file) return file;
    var part = await recordPart(request, pathname);
    if (part) {
      ctx.waitUntil(saveLogs());
      return part;
    }
    var response = await express.fetch(request, env, ctx);
    if (request.method !== 'GET' && request.method !== 'HEAD') ctx.waitUntil(Promise.all([hub().kick(), push.run()]));
    ctx.waitUntil(saveLogs());
    return response;
  },
  async scheduled(event, env, ctx) {
    var job = event.cron === DAILY ? Invoices.ensureMonth() : RoomItems.snapshot(new Date(event.scheduledTime).getUTCFullYear());
    ctx.waitUntil(job.then(() => push.run()).finally(saveLogs));
  },
};
