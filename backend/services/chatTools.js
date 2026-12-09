/**
 * Чатботын функцүүд - Claude function calling-оор дуудна
 * Хэн дууддаг: services/chatService.js
 *
 * Функц бүр: (me, input) → энгийн JSON объект
 *   me    - currentResident(req)-ийн үр дүн { user, unit }. ҮРГЭЛЖ token-оос олсон хэрэглэгч,
 *           Claude-аас ирсэн id-д итгэхгүй, тиймээс input-д user_id, unit_id байхгүй
 *   input - Claude-ийн өгсөн параметрүүд (limit гэх мэт)
 * Токен хэмнэхийн тулд зөвхөн хэрэгтэй талбаруудыг буцааж, урт текстийг таслана
 *
    * getMyBill(me) - энэ сарын нэхэмжлэл + өмнөх саруудын өр
    * getPaymentHistory(me, input) - сүүлийн төлбөрүүд { limit? }
    * getMyRequests(me, input) - миний илгээсэн хүсэлтүүд { limit? }
    * getAnnouncements(me, input) - миний орцонд харагдах зарлалууд { limit? }
    * getPolls(me) - миний орцонд явагдаж буй санал хураалтууд (миний саналтай) + сүүлд дууссан 3
    * getBankAccount(me) - төлбөр шилжүүлэх данс (банк, дугаар, хүлээн авагч), гүйлгээний утга, энэ сард төлөх дүн
    * createRequest(me, input) - хүсэлт илгээнэ (services/actions) { category, title, description? }
    * undoRequest(me) - хамгийн сүүлийн хүсэлтийг буцаана (services/actions)
    * votePoll(me, input) - гарчиг, сонголтын нэрээр санал өгөх / солих (services/actions.vote) { poll?, option }
    * run(name, me, input) - Claude-ийн хүссэн функцийг нэрээр нь ажиллуулна. actions-ийн 400/404 алдааг { error } болгоно
    * TOOLS - Claude-д өгөх функцүүдийн тайлбар (name, description, input_schema)
 *
 * day(d) - (дотоод) Date → '2026-11-15'
 * limitOf(input, fallback) - (дотоод) limit-ийг 1..MAX_LIMIT хооронд барина
 * cut(text, max) - (дотоод) урт текстийг таслана
 */

var { Invoices, Payments, Requests, Announcements, Polls, Buildings } = require('../db/models');
var time = require('../lib/time');
var actions = require('./actions');

var MAX_LIMIT = 10;

function day(d) {
  if (!d) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : time.ymd(new Date(d));
}

function limitOf(input, fallback) {
  var n = Number(input && input.limit);
  return n >= 1 ? Math.min(Math.floor(n), MAX_LIMIT) : fallback;
}

function cut(text, max) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max) + '…' : text;
}

var BILL_STATUS = { unpaid: 'төлөөгүй', partial: 'хэсэгчлэн төлсөн', paid: 'төлсөн' };
var REQUEST_STAGE = { new: 'шинэ', assigned: 'засварчин томилсон', progress: 'хийгдэж байна', done: 'шийдэгдсэн' };
var PAY_METHOD = { cash: 'бэлэн', bank: 'дансаар', card: 'карт' };

async function getMyBill(me) {
  var [current, invoices] = await Promise.all([
    Invoices.currentForUnit(me.unit.id),
    Invoices.forUnit(me.unit.id),
  ]);

  var debt = invoices
    .filter(function (i) { return i.status !== 'paid' && (!current || i.id !== current.id); })
    .reduce(function (sum, i) { return sum + i.amount - Number(i.paid); }, 0);

  return {
    current: current && {
      period: current.period,
      amount: current.amount,
      paid: current.paid,
      left: current.amount - current.paid,
      due_date: day(current.due_date),
      status: BILL_STATUS[current.status] || current.status,
    },
    debt: debt,
  };
}

async function getPaymentHistory(me, input) {
  var rows = await Payments.forUnit(me.unit.id, limitOf(input, 5));
  return {
    payments: rows.map(function (p) {
      return { period: p.period, amount: p.amount, method: PAY_METHOD[p.method] || p.method, paid_at: day(p.paid_at) };
    }),
  };
}

async function getMyRequests(me, input) {
  var rows = await Requests.forUser(me.user.id, limitOf(input, 5));
  return {
    requests: rows.map(function (r) {
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        stage: REQUEST_STAGE[r.stage] || r.stage,
        rejected: r.status === 'rejected',
        assigned_to: r.assigned_name || null,
        created_at: day(r.created_at),
        resolved_at: day(r.resolved_at),
      };
    }),
  };
}

async function getAnnouncements(me, input) {
  var rows = await Announcements.forEntrance(me.unit.entrance_id, limitOf(input, 5));
  return {
    announcements: rows.map(function (a) {
      return {
        title: a.title,
        body: cut(a.body, 400),
        important: !!a.important,
        audience: a.audience === 'all' ? 'бүх орц' : a.audience + '-р орц',
        created_at: day(a.created_at),
      };
    }),
  };
}

async function getPolls(me) {
  var [polls, myVotes] = await Promise.all([Polls.list(me.unit.entrance_id), Polls.votesOfUnit(me.unit.id)]);

  var active = await Promise.all(
    polls
      .filter(function (p) { return p.status === 'active'; })
      .map(function (p) { return Polls.results(p.id); })
  );

  return {
    active: active.map(function (p) {
      var mine = p.options.find(function (o) { return o.id === myVotes[p.id]; });
      return {
        title: p.title,
        ends_at: day(p.ends_at),
        options: p.options.map(function (o) { return { label: o.label, votes: o.votes }; }),
        turnout_percent: p.turnout_percent,
        my_vote: mine ? mine.label : null,
      };
    }),
    ended: polls
      .filter(function (p) { return p.status === 'ended'; })
      .slice(0, 3)
      .map(function (p) {
        return {
          title: p.title,
          ended_at: day(p.ends_at),
          turnout_percent: p.turnout_percent,
          passed: p.turnout_percent >= p.threshold_percent && p.yes_votes * 2 > p.votes,
        };
      }),
  };
}

async function getBankAccount(me) {
  var [building, current] = await Promise.all([
    Buildings.forEntrance(me.unit.entrance_id),
    Invoices.currentForUnit(me.unit.id),
  ]);
  if (!building || !building.bank_account) return { bank: null, note: 'СӨХ данс тохируулаагүй байна' };
  return {
    bank: building.bank_name,
    account: building.bank_account,
    receiver: building.bank_receiver,
    reference: me.unit.code + ' тоот',
    left: current ? Math.max(current.amount - current.paid, 0) : null,
  };
}

var LIMIT_INPUT = {
  type: 'object',
  properties: {
    limit: { type: 'integer', description: 'Хэдийг авах (1-10). Өгөхгүй бол 5' },
  },
  additionalProperties: false,
};

var NO_INPUT = { type: 'object', properties: {}, additionalProperties: false };

var TOOLS = [
  {
    name: 'getMyBill',
    description: 'Оршин суугчийн энэ сарын нэхэмжлэл (дүн, төлсөн, үлдэгдэл, эцсийн хугацаа, төлөв) ба өмнөх саруудын төлөгдөөгүй өр.',
    input_schema: NO_INPUT,
  },
  {
    name: 'getPaymentHistory',
    description: 'Оршин суугчийн хийсэн төлбөрүүдийн түүх, шинээс нь (аль сарынх, дүн, хэлбэр, огноо).',
    input_schema: LIMIT_INPUT,
  },
  {
    name: 'getMyRequests',
    description: 'Оршин суугчийн илгээсэн санал хүсэлтүүд (засвар, цэвэрлэгээ г.м.) ба төлөв, томилогдсон засварчин.',
    input_schema: LIMIT_INPUT,
  },
  {
    name: 'getAnnouncements',
    description: 'Оршин суугчийн орцонд харагдах СӨХ-ийн зарлалууд, шинээс нь (хурал, засвар, мэдэгдэл).',
    input_schema: LIMIT_INPUT,
  },
  {
    name: 'getPolls',
    description: 'Явагдаж буй санал хураалтууд (сонголт, санал, ирц, оршин суугч саналаа өгсөн эсэх) ба сүүлд дууссан 3.',
    input_schema: NO_INPUT,
  },
  {
    name: 'getBankAccount',
    description: 'СӨХ-ийн төлбөр хүлээн авах данс: банк, дансны дугаар, хүлээн авагчийн нэр, гүйлгээний утга (тоот), энэ сард төлөх үлдэгдэл. "Хаашаа шилжүүлэх вэ", "дансны дугаар" гэх мэт асуултад.',
    input_schema: NO_INPUT,
  },
  {
    name: 'createRequest',
    description: 'Оршин суугчийн нэрээр СӨХ-д санал хүсэлт ИЛГЭЭНЭ (засвар, цэвэрлэгээ, лифт г.м.). Асуудал нь тодорхой бол шууд илгээ.',
    input_schema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: Requests.categories, description: 'plumbing = сантехник/ус, electrical = цахилгаан, cleaning = цэвэрлэгээ, elevator = лифт, other = бусад' },
        title: { type: 'string', description: 'Товч гарчиг, 150 тэмдэгт хүртэл' },
        description: { type: 'string', description: 'Дэлгэрэнгүй (оршин суугчийн бичсэнээр)' },
      },
      required: ['category', 'title'],
      additionalProperties: false,
    },
  },
  {
    name: 'votePoll',
    description: 'Идэвхтэй санал хураалтад тоотын нэрээр санал ӨГНӨ эсвэл өгсөн саналаа СОЛИНО (буцаах = өөр сонголтоор дахин өгөх). Сонголтыг оршин суугч тодорхой хэлсэн үед л дууд.',
    input_schema: {
      type: 'object',
      properties: {
        poll: { type: 'string', description: 'Санал хураалтын гарчгийн хэсэг (ганц идэвхтэй бол заавал биш)' },
        option: { type: 'string', description: 'Сонголтын нэр яг таг, жишээ нь "Зөвшөөрнө"' },
      },
      required: ['option'],
      additionalProperties: false,
    },
  },
  {
    name: 'undoRequest',
    description: 'Оршин суугчийн хамгийн сүүлд илгээсэн хүсэлтийг БУЦААЖ устгана (хариуцагч оноогоогүй бол). "Буцаа", "андуурлаа", "хүсэлтээ цуцал" гэвэл.',
    input_schema: NO_INPUT,
  },
];

async function createRequest(me, input) {
  var r = await actions.createRequest(me, input);
  return { done: true, category: r.category, title: r.title };
}

async function undoRequest(me) {
  var r = await actions.undoRequest(me);
  return { undone: true, category: r.category, title: r.title };
}

async function votePoll(me, input) {
  var text = function (s) { return String(s || '').trim().toLowerCase(); };
  var active = (await Polls.list(me.unit.entrance_id)).filter(function (p) { return p.status === 'active'; });
  var polls = input.poll ? active.filter(function (p) { return text(p.title).includes(text(input.poll)); }) : active;
  if (!polls.length) return { error: 'Ийм идэвхтэй санал хураалт алга' };
  if (polls.length > 1) return { error: 'Аль санал хураалт болохыг тодруул', polls: polls.map(function (p) { return p.title; }) };

  var poll = await Polls.results(polls[0].id);
  var option = poll.options.find(function (o) { return text(o.label) === text(input.option); });
  if (!option) return { error: 'Ийм сонголт алга', options: poll.options.map(function (o) { return o.label; }) };

  await actions.vote(me.user.id, poll.id, option.id);
  return { done: true, poll: poll.title, option: option.label };
}

var HANDLERS = { getMyBill, getPaymentHistory, getMyRequests, getAnnouncements, getPolls, getBankAccount, createRequest, undoRequest, votePoll };

async function run(name, me, input) {
  var handler = HANDLERS[name];
  if (!handler) throw new Error('Мэдэгдэхгүй функц: ' + name);
  try {
    return await handler(me, input || {});
  } catch (err) {
    if (err.status) return { error: err.message };
    throw err;
  }
}

module.exports = { TOOLS, run, getMyBill, getPaymentHistory, getMyRequests, getAnnouncements, getPolls, getBankAccount };
