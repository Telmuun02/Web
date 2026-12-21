/**
 * knex командын тохиргоо: локал SQLite болон seeds хавтас.
 */

var path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

var Client = require('./clients/local');

var development = {
  client: Client,
  connection: { filename: Client.FILE },
  useNullAsDefault: true,
  seeds: { directory: path.join(__dirname, 'seeds') },
};

module.exports = {
  development: development,
  big: { ...development, seeds: { directory: path.join(__dirname, 'seeds-big') } },
};
