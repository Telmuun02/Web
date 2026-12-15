var OFFSET_MS = 8 * 60 * 60 * 1000;

function shifted(date) {
  return new Date((date ? date.getTime() : Date.now()) + OFFSET_MS);
}

function ymd(date) {
  return shifted(date).toISOString().slice(0, 10);
}

function monthStart(monthsAgo) {
  var d = shifted();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - (monthsAgo || 0));
  return d.toISOString().slice(0, 8) + '01';
}

function monthStartDate() {
  return new Date(monthStart(0) + 'T00:00:00+08:00');
}

function toDb(date) {
  return shifted(date).toISOString().slice(0, 19).replace('T', ' ');
}

function fromDb(text) {
  return new Date(text.replace(' ', 'T') + '+08:00').toISOString();
}

function parseLocal(text) {
  if (typeof text !== 'string') return new Date(text);
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(text)) return new Date(text);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) text += 'T00:00';
  return new Date(text + '+08:00');
}

module.exports = { ymd, monthStart, monthStartDate, toDb, fromDb, parseLocal };
