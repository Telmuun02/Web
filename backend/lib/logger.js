/**
 * Төвлөрсөн logger — log.info({ id: 1 }, 'Нэвтэрлээ') гэж хэрэглэнэ
 * console руу JSON мөр бичнэ: компьютер дээр (wrangler dev) терминалд,
 * Cloudflare дээр dashboard → Workers → Logs-д (npm run logs:production)
 * Хөгжүүлэлтэд debug хүртэл, production-д info-оос дээш бичнэ (LOG_LEVEL-ээр солино)
 * Worker дээр info-оос дээш мөрийг мөн дараалалд хийнэ — хүсэлтийн дараа worker.js → saveLogs() logs хүснэгтэд бичнэ.
 *   Мөр бүрт adminId — тухайн хүсэлтийн нэвтэрсэн ажилтан (middleware/auth.js → context.run), байхгүй бол хоосон
 * Нууц үг, token логт хэзээ ч бичигдэхгүй. level, msg-ийг obj дотрх ижил нэртэй талбар дарж чадахгүй
 *
 * create(bindings) - (дотоод) info, warn, error, child... бүхий logger; bindings мөр бүрт нэмэгдэнэ
 * clean(obj) - (дотоод) нууц талбарыг нууж, Error-ийг { message, stack } болгоно
 * drain() - DB-д бичигдээгүй мөрүүдийг ({ adminId, line }) авч дарааллыг хоослоно (worker.js)
 * context - AsyncLocalStorage: context.run({ adminId }, next) — дотор нь бичсэн лог тэр ажилтанд хамаарна
 */

var { AsyncLocalStorage } = require('node:async_hooks');
var { isWorker } = require('./runtime');

var LEVELS = { trace: 10, debug: 20, info: 30, warn: 40, error: 50, fatal: 60 };
var SECRET_KEYS = ['password', 'token'];
var MAX_PENDING = 200;
var pending = [];
var context = new AsyncLocalStorage();

function level() {
  return process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');
}

function clean(obj) {
  var out = {};
  for (var key in obj) {
    var v = obj[key];
    if (SECRET_KEYS.indexOf(key) !== -1) out[key] = '[Redacted]';
    else if (v instanceof Error) out[key] = { message: v.message, stack: v.stack };
    else out[key] = v;
  }
  return out;
}

function create(bindings) {
  var logger = {};

  Object.keys(LEVELS).forEach(function (name) {
    logger[name] = function (obj, msg) {
      if (LEVELS[name] < LEVELS[level()]) return;
      if (typeof obj === 'string') {
        msg = obj;
        obj = {};
      }
      var line = Object.assign({ level: name }, bindings, clean(obj || {}), { level: name, msg: msg });
      var write = LEVELS[name] >= 50 ? console.error : LEVELS[name] >= 40 ? console.warn : console.log;
      write(JSON.stringify(line));
      if (isWorker && LEVELS[name] >= LEVELS.info && pending.length < MAX_PENDING) {
        pending.push({ adminId: (context.getStore() || {}).adminId, line: line });
      }
    };
  });

  logger.child = function (extra) {
    return create(Object.assign({}, bindings, extra));
  };
  return logger;
}

function drain() {
  return pending.splice(0);
}

module.exports = create({});
module.exports.drain = drain;
module.exports.context = context;
