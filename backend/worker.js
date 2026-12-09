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
 * cameraVideo(request, id) - (дотоод) /api/resident/cameras/:id/video → нэвтэрсэн хүнд камерын mp4-ийг R2-аас шууд урсгана.
 *   Range толгойг R2-д шууд өгч 206 буцаана. Өмнө нь Express-ээр 2MB хэсэг бүрийг санах ойд уншиж дамжуулдаг байсан —
 *   production-д видео гарахгүй байсан (Worker-ийн CPU хязгаар), урсгавал CPU бараг зарцуулахгүй
 * saveLogs() - (дотоод) logger-ийн дараалсан мөрүүдийг logs хүснэгтэд бичнэ. Хүсэлт, cron бүрийн дараа ctx.waitUntil-ээр
 *   (хариуг удаашруулахгүй). Алдаа гарвал зөвхөн console-д — logger-оор бичвэл дахин дараалалд орно
 * fetch(request, env, ctx) - Cloudflare-ийн хүсэлт бүр эндээс эхэлнэ
 * scheduled(event, env, ctx) - cron (wrangler.jsonc → triggers):
 *   өдөр бүр 00:05 (Монгол, DAILY) энэ сарын нэхэмжлэл үүсээгүй бол үүсгэнэ (Invoices.ensureMonth),
 *   жилийн сүүлд бүх айлын өрөөг альбомд хадгална
 */

import http from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import Client_D1 from './db/clients/d1.js';
import storage from './lib/storage.js';
import { tokenFrom, identify } from './lib/realtime/identify.js';
import cameras from './lib/cameras.js';
import RoomItems from './db/models/roomItems.js';
import Invoices from './db/models/invoices.js';
import Logs from './db/models/logs.js';
import log from './lib/logger.js';
import app from './app.js';

export { RealtimeHub } from './lib/realtime/durable.js';

var PORT = 3000;
var DAILY = '5 16 * * *';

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

async function cameraVideo(request, id) {
  if (!(await identify(tokenFrom(request.headers.get('Cookie'), request.url)))) return Response.json({ error: 'Нэвтрээгүй байна' }, { status: 401 });
  var cam = cameras.list.find(function (c) { return c.id === id; });
  var obj;
  try {
    obj = cam && (await env.FILES.get(cam.key, { range: request.headers }));
  } catch (err) {
    var head = await env.FILES.head(cam.key);
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + (head ? head.size : 0) } });
  }
  if (!obj) return Response.json({ error: 'Дохио алга' }, { status: 404 });

  var headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' };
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
    var camera = /^\/api\/resident\/cameras\/([\w-]+)\/video$/.exec(pathname);
    if (camera) return cameraVideo(request, camera[1]);
    var response = await express.fetch(request, env, ctx);
    if (request.method !== 'GET' && request.method !== 'HEAD') ctx.waitUntil(hub().kick());
    ctx.waitUntil(saveLogs());
    return response;
  },
  async scheduled(event, env, ctx) {
    var job = event.cron === DAILY ? Invoices.ensureMonth() : RoomItems.snapshot(new Date(event.scheduledTime).getUTCFullYear());
    ctx.waitUntil(job.finally(saveLogs));
  },
};
