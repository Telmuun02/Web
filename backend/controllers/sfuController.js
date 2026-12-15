var API = 'https://rtc.live.cloudflare.com/v1/apps/';
var STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }];

async function proxy(req, res) {
  var hasBody = req.body && Object.keys(req.body).length > 0;
  var r = await fetch(API + process.env.SFU_APP_ID + '/sessions/' + req.params[0], {
    method: req.method,
    headers: { Authorization: 'Bearer ' + process.env.SFU_TOKEN, 'Content-Type': 'application/json' },
    body: hasBody ? JSON.stringify(req.body) : undefined,
  });
  res.status(r.status).json(await r.json());
}

async function ice(req, res) {
  if (!process.env.TURN_KEY_ID) return res.json({ iceServers: STUN });
  var r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + process.env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.TURN_KEY_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: 86400 }),
  });
  var data = await r.json();
  (data.iceServers || []).forEach(function (s) {
    s.urls = [].concat(s.urls).filter(function (u) { return !/:53\b/.test(u); });
  });
  res.status(r.status).json(data);
}

module.exports = { proxy, ice };
