var express = require('express');
var cookieParser = require('cookie-parser');
var log = require('./lib/logger');

var apiRouter = require('./routes/api');

var app = express();

// Cloudflare-аар дамжих тул req.ip-г X-Forwarded-For-оос авна.
app.set('trust proxy', true);

/**
 * Доорх нь middleware уудыг хийсэн ба эдгээрээр дамжиж хүсэлт ирэх болно.
 * Хүсэлт бүр wrangler-ийн терминал болон Cloudflare Logs-д өөрөө бүртгэгдэнэ.
 */

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use('/api', apiRouter);

app.use('/api', function (req, res) {
  res.status(404).json({ error: 'Зам олдсонгүй' });
});

app.use(function (err, req, res, next) {
  if (res.headersSent) return next(err);

  var status = err.status || 500;

  if (status < 500) {
    log.warn({ method: req.method, url: req.originalUrl, reason: err.message }, 'Буруу хүсэлт');
    return res.status(status).json({ error: 'Хүсэлт буруу байна' });
  }

  log.error({
    err: err,
    method: req.method,
    url: req.originalUrl,
    user: req.user ? req.user.id + ':' + req.user.role : null,
  }, 'Серверийн алдаа');
  res.status(status).json({ error: 'Серверийн алдаа' });
});

module.exports = app;
