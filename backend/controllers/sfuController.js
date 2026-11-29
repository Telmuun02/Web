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
 * proxy(req, res, next) - express handler
 */

var API = 'https://rtc.live.cloudflare.com/v1/apps/';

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

module.exports = { proxy };
