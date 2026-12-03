/**
 * Төвлөрсөн logger — log.info({ id: 1 }, 'Нэвтэрлээ') гэж хэрэглэнэ
 * console руу JSON мөр бичнэ: компьютер дээр (wrangler dev) терминалд,
 * Cloudflare дээр dashboard → Workers → Logs-д (npm run logs:production)
 * Хөгжүүлэлтэд debug хүртэл, production-д info-оос дээш бичнэ (LOG_LEVEL-ээр солино)
 * Нууц үг, token логт хэзээ ч бичигдэхгүй
 *
 * create(bindings) - (дотоод) info, warn, error, child... бүхий logger; bindings мөр бүрт нэмэгдэнэ
 * clean(obj) - (дотоод) нууц талбарыг нууж, Error-ийг { message, stack } болгоно
 */

var LEVELS = { trace: 10, debug: 20, info: 30, warn: 40, error: 50, fatal: 60 };
var SECRET_KEYS = ['password', 'token'];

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
      var line = Object.assign({ level: name }, bindings, clean(obj || {}), { msg: msg });
      var write = LEVELS[name] >= 50 ? console.error : LEVELS[name] >= 40 ? console.warn : console.log;
      write(JSON.stringify(line));
    };
  });

  logger.child = function (extra) {
    return create(Object.assign({}, bindings, extra));
  };
  return logger;
}

module.exports = create({});
