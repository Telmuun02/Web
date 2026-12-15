/**
 * Knex-ийн SQL-ийг Cloudflare D1 руу илгээдэг client. D1 холболтыг worker.js дахь Client_D1.use(env.DB)-ээс авна.
 */

var Client_SQLite3 = require('knex/lib/dialects/sqlite3');
var values = require('../values');

var DB = null;

class Client_D1 extends Client_SQLite3 {
  _driver() {
    return {};
  }

  async acquireConnection() {
    return {};
  }

  async releaseConnection() {}

  async acquireRawConnection() {
    return {};
  }

  async destroyRawConnection() {}

  async _query(conn, obj) {
    if (!obj.sql) throw new Error('The query is empty');
    var res = await DB.prepare(obj.sql).bind(...values.toParams(obj.bindings)).all();
    obj.response = values.fromRows(res.results);
    obj.context = { lastID: res.meta.last_row_id, changes: res.meta.changes };
    return obj;
  }

  async batch(queries) {
    var stmts = queries.map(function (q) {
      return DB.prepare(q.sql).bind(...values.toParams(q.bindings));
    });
    var results = await DB.batch(stmts);
    return results.map(function (res) {
      return { rows: values.fromRows(res.results), lastID: res.meta.last_row_id, changes: res.meta.changes };
    });
  }
}

Client_D1.use = function (binding) {
  DB = binding;
};

module.exports = Client_D1;
