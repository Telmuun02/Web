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
