/**
 * Хүснэгт бүрт нийтлэг all, find, where, create, update, remove функцуудыг үүсгэдэг createModel.
 */

var db = require('..');
var { now } = require('../sql');

function createModel(table, options) {
  options = options || {};
  var columns = options.columns || '*';
  var timestamps = options.timestamps !== false;

  async function all() {
    return db(table).select(columns).orderBy('id');
  }

  async function find(id) {
    return db(table).select(columns).where({ id: id }).first();
  }

  async function where(conditions) {
    return db(table).select(columns).where(conditions);
  }

  async function create(data) {
    var [id] = await db(table).insert(data);
    return find(id);
  }

  async function update(id, data) {
    if (timestamps) data = Object.assign({}, data, { updated_at: now() });
    await db(table).where({ id: id }).update(data);
    return find(id);
  }

  async function remove(id) {
    return db(table).where({ id: id }).del();
  }

  return { all, find, where, create, update, remove };
}

module.exports = createModel;
