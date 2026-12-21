var bcrypt = require('bcryptjs');

var BUILDINGS = 500;
var ENTRANCES = 3;
var UNITS = 100;
var USERS_PER_UNIT = 2;
var MONTHS = 36;
var REQUESTS = 50000;
var POLLS = 24;
var MESSAGES = 1000000;

var TOTAL_UNITS = BUILDINGS * UNITS;
var DAYS = MONTHS * 30;
var MONTH = "'now', '+8 hours', 'start of month'";

function seq(name, count) {
  return `${name}(n) AS (SELECT 0 UNION ALL SELECT n + 1 FROM ${name} WHERE n < ${count - 1})`;
}

function rand(max) {
  return `(abs(random()) % ${max})`;
}

function ago(days) {
  return `datetime('now', '+8 hours', '-' || (${days}) || ' days')`;
}

async function nextId(knex, table) {
  var row = await knex(table).max('id as id').first();
  return (row.id || 0) + 1;
}

async function seed(knex) {
  var superAdmin = await knex('admins').where({ level: 'super' }).first('id');
  if (!superAdmin) throw new Error('Эхлээд npm run seed ажиллуулна уу');
  var existing = await knex('buildings').count('id as n').first();
  if (existing.n >= BUILDINGS) throw new Error('Том өгөгдөл аль хэдийн орсон байна');

  var hash = await bcrypt.hash('11111111', 10);
  var first = {};
  for (var t of ['buildings', 'admins', 'entrances', 'units', 'users', 'invoices', 'polls', 'poll_options']) first[t] = await nextId(knex, t);

  var steps = {
    buildings: `WITH RECURSIVE ${seq('b', BUILDINGS)}
      INSERT INTO buildings (id, name, address, district, khoroo, built_year)
      SELECT ${first.buildings} + n, 'СӨХ ' || (n + 1), 'Туршилтын хаяг ' || (n + 1), 'Баянзүрх', (n % 30 + 1) || '-р хороо', 1990 + n % 35 FROM b`,

    admins: `WITH RECURSIVE ${seq('b', BUILDINGS)}
      INSERT INTO admins (id, name, phone, email, password_hash, position, super_id)
      SELECT ${first.admins} + n, 'СӨХ ' || (n + 1) || ' админ', 76000000 + n || '', 'big' || (n + 1) || '@sukh.mn', '${hash}', 'chairman', ${superAdmin.id} FROM b`,

    entrances: `WITH RECURSIVE ${seq('b', BUILDINGS)}, ${seq('e', ENTRANCES)}
      INSERT INTO entrances (id, building_id, number, floors, units_per_floor, manager_id)
      SELECT ${first.entrances} + b.n * ${ENTRANCES} + e.n, ${first.buildings} + b.n, e.n + 1, 9, 4, ${first.admins} + b.n FROM b CROSS JOIN e`,

    units: `WITH RECURSIVE ${seq('b', BUILDINGS)}, ${seq('i', UNITS)}
      INSERT INTO units (id, entrance_id, code, floor, area_m2)
      SELECT ${first.units} + b.n * ${UNITS} + i.n, ${first.entrances} + b.n * ${ENTRANCES} + i.n * ${ENTRANCES} / ${UNITS},
        (i.n * ${ENTRANCES} / ${UNITS} + 1) || '-' || printf('%02d', i.n + 1), i.n % 34 / 4 + 1, 45 + ${rand(45)} FROM b CROSS JOIN i`,

    users: `WITH RECURSIVE ${seq('k', TOTAL_UNITS * USERS_PER_UNIT)}
      INSERT INTO users (id, unit_id, name, phone, password_hash)
      SELECT ${first.users} + k.n, u.id, u.code || ' тоот', 70000000 + k.n || '', '${hash}'
      FROM k JOIN units u ON u.id = ${first.units} + k.n / ${USERS_PER_UNIT}`,

    invoices: `WITH RECURSIVE ${seq('m', MONTHS)}
      INSERT INTO invoices (unit_id, period, amount, due_date, status)
      SELECT u.id, date(${MONTH}, '-' || m.n || ' months'), 85000, date(${MONTH}, '-' || m.n || ' months', '+1 month', '+9 days'),
        CASE WHEN m.n = 0 THEN iif(${rand(100)} < 60, 'paid', 'unpaid')
             WHEN u.id * 7919 % 100 < 15 AND m.n <= 1 + u.id % 6 THEN 'unpaid'
             ELSE 'paid' END
      FROM m CROSS JOIN units u WHERE u.id >= ${first.units} ORDER BY m.n DESC, u.id`,

    invoice_lines: `INSERT INTO invoice_lines (invoice_id, position, name, amount)
      SELECT i.id, l.column1, l.column2, l.column3
      FROM invoices i CROSS JOIN (VALUES (0, 'СӨХ-ийн хураамж', 44800), (1, 'Лифт', 12000), (2, 'Хамгаалалт, камер', 18000), (3, 'Хог хаягдал', 10200)) l
      WHERE i.id >= ${first.invoices}`,

    payments: `INSERT INTO payments (invoice_id, amount, method, paid_at)
      SELECT id, amount, CASE id % 4 WHEN 0 THEN 'bank' WHEN 1 THEN 'qpay' WHEN 2 THEN 'cash' ELSE 'card' END,
        datetime(period, '+' || (abs(random()) % iif(period = date(${MONTH}), CAST(strftime('%d', 'now', '+8 hours') AS INTEGER), 28)) || ' days')
      FROM invoices WHERE id >= ${first.invoices} AND status = 'paid'`,

    requests: `WITH RECURSIVE ${seq('r', REQUESTS)},
      picked AS MATERIALIZED (SELECT n, ${first.users} + ${rand(TOTAL_UNITS * USERS_PER_UNIT)} AS user_id, ${DAYS} * (1 - n * 1.0 / ${REQUESTS}) AS age FROM r)
      INSERT INTO requests (unit_id, created_by, assigned_to, category, title, description, status, resolved_at, created_at, updated_at)
      SELECT u.unit_id, u.id, iif(p.age > 14 OR p.n % 3 > 0, ${first.admins} + (u.unit_id - ${first.units}) / ${UNITS}, NULL),
        CASE p.n % 5 WHEN 0 THEN 'plumbing' WHEN 1 THEN 'electrical' WHEN 2 THEN 'cleaning' WHEN 3 THEN 'elevator' ELSE 'other' END,
        'Туршилтын хүсэлт ' || (p.n + 1), 'Ачааллын туршилтад зориулсан хүсэлт.',
        CASE WHEN p.age > 14 OR p.n % 3 = 2 THEN 'resolved' WHEN p.n % 3 = 1 THEN 'in_progress' ELSE 'open' END,
        iif(p.age > 14 OR p.n % 3 = 2, ${ago('max(0, p.age - 1)')}, NULL), ${ago('p.age')}, ${ago('p.age')}
      FROM picked p CROSS JOIN users u ON u.id = p.user_id`,

    polls: `WITH RECURSIVE ${seq('p', POLLS)}
      INSERT INTO polls (id, title, starts_at, ends_at, created_at)
      SELECT ${first.polls} + n, 'Туршилтын санал хураалт ' || (n + 1), ${ago(`${DAYS} * (1 - n * 1.0 / ${POLLS})`)},
        ${ago(`${DAYS} * (1 - n * 1.0 / ${POLLS}) - 14`)}, ${ago(`${DAYS} * (1 - n * 1.0 / ${POLLS})`)} FROM p`,

    poll_options: `WITH RECURSIVE ${seq('p', POLLS)}, ${seq('o', 2)}
      INSERT INTO poll_options (id, poll_id, label, position)
      SELECT ${first.poll_options} + p.n * 2 + o.n, ${first.polls} + p.n, iif(o.n = 0, 'Тийм', 'Үгүй'), o.n FROM p CROSS JOIN o`,

    poll_votes: `INSERT INTO poll_votes (poll_id, option_id, unit_id, user_id, created_at)
      SELECT p.id, ${first.poll_options} + (p.id - ${first.polls}) * 2 + ${rand(2)}, u.id, ${first.users} + (u.id - ${first.units}) * ${USERS_PER_UNIT}, p.starts_at
      FROM polls p CROSS JOIN units u WHERE p.id >= ${first.polls} AND u.id >= ${first.units} AND ${rand(100)} < 70`,

    chat_messages: `WITH RECURSIVE ${seq('c', MESSAGES)},
      picked AS MATERIALIZED (SELECT n, ${first.units} + ${rand(TOTAL_UNITS)} AS unit_id, ${rand(10)} AS kind FROM c)
      INSERT INTO chat_messages (room, sender_type, sender_id, body, created_at)
      SELECT iif(p.kind < 3, 'entrance:' || u.entrance_id, 'soh:' || u.id), iif(p.kind > 6, 'admin', 'user'),
        iif(p.kind > 6, ${first.admins} + (u.id - ${first.units}) / ${UNITS}, ${first.users} + (u.id - ${first.units}) * ${USERS_PER_UNIT}),
        'Туршилтын мессеж ' || (p.n + 1), ${ago(`${DAYS} * (1 - p.n * 1.0 / ${MESSAGES})`)}
      FROM picked p CROSS JOIN units u ON u.id = p.unit_id`,
  };

  await knex.transaction(async function (trx) {
    for (var name in steps) {
      console.time(name);
      await trx.raw(steps[name]);
      console.timeEnd(name);
    }
    await trx.raw('UPDATE push_cursor SET last_id = (SELECT MAX(id) FROM change_log)');
  });
}

module.exports = { seed };
