import { DurableObject } from 'cloudflare:workers';
import changes from './changes.js';
import meeting from './meeting.js';
import logger from '../logger.js';

var POLL_MS = 30000;
var log = logger.child({ module: 'realtime' });

export class RealtimeHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request) {
    var client = Object.assign({ id: crypto.randomUUID() }, JSON.parse(decodeURIComponent(request.headers.get('x-realtime-client'))));
    if (!this.ctx.getWebSockets().length) {
      await this.ctx.storage.put('lastId', await changes.latestId());
    }

    var [browser, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(client);
    log.info({ role: client.role, unitId: client.unitId, online: this.ctx.getWebSockets().length }, 'Realtime холбогдлоо');

    await this.schedule();
    return new Response(null, { status: 101, webSocket: browser });
  }

  async kick() {
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now());
  }

  async alarm() {
    try {
      await this.run();
    } catch (err) {
      log.error({ err: err }, 'Realtime шалгалт амжилтгүй');
    }
    await this.schedule();
  }

  hub() {
    return {
      sockets: () => this.ctx.getWebSockets(),
      info: (ws) => ws.deserializeAttachment(),
      set: (ws, patch) => ws.serializeAttachment(Object.assign(ws.deserializeAttachment(), patch)),
    };
  }

  webSocketMessage(ws, message) {
    try {
      meeting.handle(ws, JSON.parse(message), this.hub());
    } catch (err) {
      log.warn({ err: err }, 'Realtime: буруу мессеж');
    }
  }

  webSocketClose(ws, code) {
    meeting.leave(ws, this.hub());
    var client = ws.deserializeAttachment();
    log.info({ role: client.role, unitId: client.unitId, code: code }, 'Realtime саллаа');
    try {
      ws.close(code >= 3000 || code === 1000 ? code : 1000);
    } catch (err) {}
  }

  async run() {
    var sockets = this.ctx.getWebSockets();
    if (!sockets.length) return;

    var lastId = await this.ctx.storage.get('lastId');
    var list = await changes.read(lastId);
    if (!list.length) return;
    await this.ctx.storage.put('lastId', list[list.length - 1].id);

    var sent = 0;
    sockets.forEach(function (ws) {
      var seen = changes.tablesFor(ws.deserializeAttachment(), list);
      if (!seen.tables.length) return;
      try {
        ws.send(JSON.stringify({ type: 'change', tables: seen.tables, inserted: seen.inserted }));
        sent++;
      } catch (err) {
        ws.close(1011, 'send failed');
      }
    });
    log.info({ changes: list.length, lastId: list[list.length - 1].id, sent: sent, online: sockets.length }, 'Realtime илгээлээ');
  }

  async schedule() {
    if (!this.ctx.getWebSockets().length) return;
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + POLL_MS);
  }
}
