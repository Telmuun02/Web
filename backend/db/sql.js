/**
 * Монголын цагаар (+8) огноо гаргах SQL хэсгүүд: now, today, monthStart, hoursAgo.
 */

var db = require('.');

var NOW = "datetime('now', '+8 hours')";

function now() {
  return db.raw(NOW);
}

function today() {
  return db.raw("date('now', '+8 hours')");
}

function monthStart(monthsAgo) {
  return db.raw("date('now', '+8 hours', 'start of month', ?)", ['-' + (monthsAgo || 0) + ' months']);
}

function hoursAgo(n) {
  return db.raw("datetime('now', '+8 hours', ?)", ['-' + n + ' hours']);
}

module.exports = { NOW, now, today, monthStart, hoursAgo };
