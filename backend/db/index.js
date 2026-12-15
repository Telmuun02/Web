/**
 * Knex-ийг үүсгэж бүх код ашиглах db объектыг гаргана.
 * Worker дотор D1, бусад үед локал SQLite client сонгоно. db.batch олон query-г нэг дор илгээнэ.
 */

var knex = require('knex');
var { isWorker } = require('../lib/runtime');

var Client = isWorker ? require('./clients/d1') : require('./clients/local');

var db = knex({ client: Client, connection: { filename: isWorker ? 'D1' : Client.FILE }, useNullAsDefault: true });

async function batch(queries) {
  // өгөгдлөө  object болгож авч байна
  var compiled = queries.map(function (q) {
    var native = q.toSQL().toNative();
    return { sql: native.sql, bindings: native.bindings };
  });
  
  return db.client.batch(compiled);
}

db.batch = batch;

module.exports = db;
