var { Sim, Payments, Requests, Messages, Polls, Alerts } = require('../../db/models');
var log = require('../../lib/logger').child({ module: 'sim' });
var { money } = require('../../lib/labels');

var methods = ['qpay', 'bank', 'card', 'cash'];
var problems = [
  ['plumbing', 'Ус дусаж байна'],
  ['electrical', 'Гэрэл асахгүй байна'],
  ['elevator', 'Лифт зогссон'],
  ['cleaning', 'Шатны хонгил бохир'],
  ['other', 'Хаалга эвдэрсэн'],
];
var chats = ['Сайн байна уу, хөршүүдээ', 'Өнөөдөр ус тасрах уу?', 'Лифт ажиллаж байна уу?', 'Баярлалаа!', 'Хурал хэдэн цагт вэ?'];
var cameras = ['Зогсоол', 'Орцны хаалга', 'Тоглоомын талбай'];
var alerts = [
  ['lift', function (n) { return n + '-р орцны лифт зогссон'; }, 'Засварчин дуудах хэрэгтэй'],
  ['cam', function () { return pick(cameras) + ' камер тасарсан'; }, 'Сүлжээ алга'],
  ['heat', function (n) { return n + '-р орцны дулаан ' + (17 + Math.random() * 2.5).toFixed(1) + '°C'; }, 'Хэвийн нь 20–24°C'],
];

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

var handlers = {
  'payment.received': async function () {
    var inv = await Sim.unpaidInvoice();
    if (!inv) return null;
    var method = pick(methods);
    var payment = await Payments.record(inv.id, { amount: inv.left, method: method, paid_at: new Date(), note: 'Симулятор', recorded_by: null });
    await Sim.mark('payments', payment.id);
    return { text: inv.code + ' тоот · ' + money(inv.left) + ' · ' + method, data: { unit: inv.code, amount: inv.left, method: method } };
  },

  'request.created': async function () {
    var who = await Sim.resident();
    if (!who) return null;
    var [category, title] = pick(problems);
    var created = await Requests.create({ unit_id: who.unit_id, created_by: who.id, category: category, title: title, description: 'Симулятор', anonymous: false });
    await Sim.mark('requests', created.id);
    return { text: '#' + created.id + ' «' + title + '» · ' + who.code + ' тоот', data: { id: created.id, title: title, unit: who.code } };
  },

  'request.closed': async function () {
    var r = await Sim.simRequest();
    if (!r) return null;
    await Requests.setStatus(r.id, 'resolved');
    return { text: '#' + r.id + ' «' + r.title + '» шийдэгдлээ', data: { id: r.id } };
  },

  'chat.message': async function () {
    var who = await Sim.resident();
    if (!who) return null;
    var body = pick(chats);
    var message = await Messages.create(Messages.entranceRoom(who.entrance_id), 'user', who.id, body);
    await Sim.mark('chat_messages', message.id);
    return { text: who.code + ' тоот: ' + body, data: { room: message.room, unit: who.code } };
  },

  'poll.voted': async function () {
    var polls = await Polls.active();
    for (var poll of polls) {
      var who = await Sim.resident(poll);
      if (!who) continue;
      var option = pick(await Sim.options(poll.id));
      var id = await Sim.vote(poll.id, option.id, who);
      await Sim.mark('poll_votes', id);
      return { text: '«' + poll.title + '» · ' + who.code + ' тоот · ' + option.label, data: { poll: poll.id, unit: who.code } };
    }
    return null;
  },

  'alert.raised': async function () {
    var [kind, title, note] = pick(alerts);
    var created = await Alerts.create({ kind: kind, title: title(1 + Math.floor(Math.random() * 3)), note: note });
    await Sim.mark('alerts', created.id);
    return { text: created.title + ' · ' + note, data: { id: created.id, kind: kind } };
  },

  'camera.motion': async function (body) {
    var camera = typeof body.camera === 'string' ? body.camera.slice(0, 60) : pick(cameras);
    var label = typeof body.label === 'string' ? body.label.slice(0, 120) : 'хөдөлгөөн илэрлээ';
    log.info({ camera: camera, label: label }, 'Камерт хөдөлгөөн илэрлээ (симулятор)');
    return { text: camera + ' · ' + label, data: { camera: camera, label: label } };
  },
};

async function emit(req, res) {
  var type = req.body.type;
  if (!handlers[type]) return res.status(400).json({ error: 'Ийм event алга: ' + type });

  var result = await handlers[type](req.body);
  if (!result) return res.status(409).json({ error: type + ': хийх зүйл алга (бүгд төлсөн, идэвхтэй санал хураалтгүй г.м.)' });

  log.info({ type: type }, 'Симулятор: ' + result.text);
  res.status(201).json({ type: type, ...result });
}

async function state(req, res) {
  res.json(await Sim.state());
}

async function reset(req, res) {
  var deleted = await Sim.clear();
  log.warn({ deleted: deleted }, 'Симуляторын өгөгдлийг устгав');
  res.json({ deleted: deleted });
}

async function polls(req, res) {
  var [list, people] = await Promise.all([Sim.polls(), Sim.phones()]);
  res.json({ polls: list, phones: people });
}

async function createPoll(req, res) {
  var title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  var labels = Array.isArray(req.body.options) ? req.body.options.filter(function (o) { return typeof o === 'string' && o.trim(); }) : [];
  if (title.length < 5) return res.status(400).json({ error: 'Асуултаа бичнэ үү (5-аас дээш тэмдэгт)' });
  if (labels.length < 2) return res.status(400).json({ error: 'Дор хаяж 2 сонголт' });

  var poll = await Sim.createPoll(title.slice(0, 200), labels.slice(0, 5));
  log.info({ poll: poll.id }, 'Симулятор: санал хураалт үүсгэв');
  res.status(201).json(poll);
}

async function votePoll(req, res) {
  var id = Number(req.params.id);
  var poll = (await Sim.polls()).find(function (p) { return p.id === id; });
  if (!poll) return res.status(404).json({ error: 'Санал хураалт олдсонгүй' });
  if (!poll.open) return res.status(409).json({ error: 'Санал хураалт хаагдсан' });

  var option = poll.options.find(function (o) { return o.id === Number(req.body.optionId); }) || pick(poll.options);
  var who;
  if (req.body.userId) {
    who = (await Sim.phones()).find(function (p) { return p.id === Number(req.body.userId); });
    if (!who) return res.status(404).json({ error: 'Ийм утас алга' });
    if (poll.entrance_id && poll.entrance_id !== who.entrance_id) return res.status(409).json({ error: 'Энэ орцны санал хураалт биш' });
    if (who.votes[id] !== undefined) return res.status(409).json({ error: 'Санал өгсөн' });
  } else {
    var skip = (await Sim.phones()).map(function (p) { return p.unit_id; });
    who = await Sim.resident(poll, skip);
    if (!who) return res.status(409).json({ error: 'Бүх айл санал өгсөн' });
  }
  await Sim.mark('poll_votes', await Sim.vote(id, option.id, who));

  log.info({ poll: id, unit: who.code, option: option.label }, 'Симулятор: санал');
  res.status(201).json({ text: who.code + ' тоот · «' + poll.title + '» · ' + option.label });
}

async function closePoll(req, res) {
  var id = Number(req.params.id);
  if (!(await Sim.isSimPoll(id))) return res.status(404).json({ error: 'Симуляторын санал хураалт олдсонгүй' });
  await Sim.closePoll(id);
  res.json({ id: id });
}

module.exports = { emit, state, reset, polls, createPoll, votePoll, closePoll };
