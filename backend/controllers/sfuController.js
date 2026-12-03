/**
 * Cloudflare Serverless SFU proxy. SFU_TOKEN browser-т ил гарахгүйн тулд хүсэлтийг энд дамжуулна.
 * /api/sfu/sessions/<зам> руу ирсэн хүсэлтийг яг тэр method, body-тойгоор
 * https://rtc.live.cloudflare.com/v1/apps/<SFU_APP_ID>/sessions/<зам> руу дамжуулна.
 *
 * Ашиглах замууд:
 *   POST /api/sfu/sessions/new                — session үүсгэнэ → { sessionId }
 *   POST /api/sfu/sessions/:id/tracks/new     — track publish (location: 'local') эсвэл pull (location: 'remote')
 *   PUT  /api/sfu/sessions/:id/renegotiate    — pull хийсний дараах answer-ийг илгээнэ
 *   PUT  /api/sfu/sessions/:id/tracks/close   — гарахдаа track-аа хаана
 * Түлхүүр: SFU_APP_ID, SFU_TOKEN (.env / Cloudflare Secrets).
 *
 * TURN: UDP хаалттай сүлжээнд (Wi-Fi, оператор, firewall) SFU руу шууд холбогдож чадахгүй тул дуу, дүрсийг
 * Cloudflare TURN-ээр TCP/TLS 443-аар дамжуулна. Түлхүүр: TURN_KEY_ID, TURN_KEY_TOKEN. Байхгүй бол зөвхөн STUN.
 *
 * proxy(req, res, next) - express handler
 * ice(req, res, next) - RTCPeerConnection-ий iceServers (24 цагийн TURN эрхтэй)
 *   GET /api/sfu/ice → { iceServers: [...] }
 */

var API = 'https://rtc.live.cloudflare.com/v1/apps/';
var STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }];

async function proxy(req, res, next) {
  try {
    var hasBody = req.body && Object.keys(req.body).length > 0;
    var r = await fetch(API + process.env.SFU_APP_ID + '/sessions/' + req.params[0], {
      method: req.method,
      headers: { Authorization: 'Bearer ' + process.env.SFU_TOKEN, 'Content-Type': 'application/json' },
      body: hasBody ? JSON.stringify(req.body) : undefined,
    });
    res.status(r.status).json(await r.json());
  } catch (err) {
    next(err);
  }
}

async function ice(req, res, next) {
  if (!process.env.TURN_KEY_ID) return res.json({ iceServers: STUN });
  try {
    var r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + process.env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.TURN_KEY_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 86400 }),
    });
    res.status(r.status).json(await r.json());
  } catch (err) {
    next(err);
  }
}

module.exports = { proxy, ice };
