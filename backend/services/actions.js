/**
 * Чатботын өгөгдөл өөрчлөх үйлдлүүд — adminChatTools, chatTools дуудна. Хуудасны controller-ууд өөрсдийн кодтой хэвээр,
 * энд тэдгээрийн шалгалт, логийг (модулийн нэр, мессеж, талбар) яг адилхан давтсан — controller-т дүрэм өөрчлөгдвөл энд ч өөрчил:
 *   recordPayment ↔ admin/invoicesController.pay, createAnnouncement ↔ admin/announcementsController.store,
 *   createPoll ↔ admin/pollsController.store, updateRequest ↔ admin/requestsController.update,
 *   createRequest ↔ user/requestsController.store, vote ↔ user/newsController.vote
 * Алдаа: Error, err.status = 400/404/409 (мессежийг хэрэглэгчид харуулж болно).
 * Буцаах (undo) нь ID авахгүй — "миний хамгийн сүүлийнх"-ийг олно: хүн бүр зөвхөн өөрийнхөө үйлдлийг буцаана.
 *
 * Ажилтан (admin):
 * recordPayment(adminId, invoiceId, { amount, method, note }) - төлбөр бүртгэнэ (үлдэгдлээс их болохгүй) → payment
 * undoPayment(adminId) - энэ ажилтны сүүлийн 24 цагт бүртгэсэн хамгийн сүүлийн төлбөрийг устгана → устгасан payment
 * createAnnouncement(adminId, { title, body, audience, sms, important, meeting }) - зарлал (meeting өгвөл хурал үүсгэж холбоно) → post
 * undoAnnouncement(adminId) - сүүлийн 24 цагт нийтэлсэн хамгийн сүүлийн зарлал (ба түүний хурал)-ыг устгана
 * createPoll(adminId, { title, description, ends_at, threshold_percent, options, audience }) - санал хураалт → poll
 * undoPoll(adminId) - сүүлийн 24 цагт үүсгэсэн хамгийн сүүлийн санал хураалтыг устгана (санал өгөөгүй бол)
 * updateRequest(adminId, id, { status?, assigned_to? }) - хүсэлтийн төлөв солих, засварчин томилох → { before, updated }.
 *   Буцаахдаа before-ийн утгаар дахин дуудна
 *
 * Оршин суугч (resident):
 * createRequest(me, { category, title, description, anonymous }) - оршин суугчийн хүсэлт → request
 * undoRequest(me) - оршин суугчийн хамгийн сүүлийн, хариуцагч оноогоогүй хүсэлтийг устгана → устгасан request
 * vote(userId, pollId, optionId) - санал өгөх / өгсөн саналаа солих (тоот нэг санал). Буцаах нь — өөр сонголтоор дахин өгөх
 *
 * fail(status, message) - (дотоод) status-тай алдаа
 * entranceOf(audience) - (дотоод) 'all' | орцны дугаар → entrance | null
 */

var db = require('../db');
var { hoursAgo } = require('../db/sql');
var { isDuplicate } = require('../db/errors');
var { Invoices, Payments, Requests, Announcements, Meetings, Polls, Entrances, Admins } = require('../db/models');
var time = require('../lib/time');
var logger = require('../lib/logger');

var logs = {
  invoices: logger.child({ module: 'admin/invoices' }),
  announcements: logger.child({ module: 'admin/announcements' }),
  polls: logger.child({ module: 'admin/polls' }),
  adminRequests: logger.child({ module: 'admin/requests' }),
  requests: logger.child({ module: 'user/requests' }),
  news: logger.child({ module: 'user/news' }),
};

var METHODS = ['cash', 'bank', 'qpay', 'card'];
var REQUEST_STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
var UNDO_HOURS = 24;

function fail(status, message) {
  var err = new Error(message);
  err.status = status;
  return err;
}

async function recordPayment(adminId, invoiceId, input) {
  var amount = Number(input.amount);
  if (!Number.isInteger(amount) || amount <= 0) throw fail(400, 'Дүн 0-ээс их бүхэл тоо байна');
  if (!METHODS.includes(input.method)) throw fail(400, 'Төлбөрийн хэлбэр буруу байна');

  var invoice = await Invoices.find(invoiceId);
  if (!invoice) throw fail(404, 'Нэхэмжлэл олдсонгүй');

  var paid = (await Payments.forInvoice(invoice.id)).reduce(function (sum, p) { return sum + p.amount; }, 0);
  if (amount > invoice.amount - paid) {
    logs.invoices.warn({ by: adminId, invoiceId: invoice.id, amount: amount, remaining: invoice.amount - paid }, 'Үлдэгдлээс их төлбөр бүртгэх оролдлого');
    throw fail(400, 'Үлдэгдлээс их дүн бүртгэх боломжгүй');
  }

  var payment = await Payments.record(invoice.id, {
    recorded_by: adminId,
    amount: amount,
    method: input.method,
    note: String(input.note || '').trim().slice(0, 255) || null,
  });
  logs.invoices.info({ by: adminId, invoiceId: invoice.id, paymentId: payment.id, amount: amount, method: input.method, remaining: invoice.amount - paid - amount }, 'Төлбөр бүртгэлээ');
  return payment;
}

async function undoPayment(adminId) {
  var payment = await db('payments')
    .where({ recorded_by: adminId })
    .where('created_at', '>=', hoursAgo(UNDO_HOURS))
    .orderBy('id', 'desc')
    .first();
  if (!payment) throw fail(404, 'Сүүлийн ' + UNDO_HOURS + ' цагт таны бүртгэсэн төлбөр алга');

  await Payments.cancel(payment.id);
  logs.invoices.info({ by: adminId, paymentId: payment.id, invoiceId: payment.invoice_id, amount: payment.amount }, 'Төлбөрийн бүртгэлийг буцаалаа');
  return payment;
}

async function createRequest(me, input) {
  var category = String(input.category || '');
  var title = String(input.title || '').trim();
  var description = String(input.description || '').trim() || null;

  if (!Requests.categories.includes(category)) throw fail(400, 'Төрлөө сонгоно уу');
  if (!title) throw fail(400, 'Гарчгаа оруулна уу');
  if (title.length > 150) throw fail(400, 'Гарчиг 150 тэмдэгтээс ихгүй');
  if (description && description.length > 2000) throw fail(400, 'Тайлбар 2000 тэмдэгтээс ихгүй');

  var created = await Requests.create({
    unit_id: me.unit.id,
    created_by: me.user.id,
    category: category,
    title: title,
    description: description,
    anonymous: input.anonymous === true,
  });
  logs.requests.info({ as: 'resident', ...(created.anonymous ? {} : { by: me.user.id, unit: me.unit.code }), requestId: created.id, category: category }, 'Хүсэлт илгээлээ');
  return { ...created, stage: Requests.stageOf(created) };
}

async function undoRequest(me) {
  var request = await db('requests')
    .where({ created_by: me.user.id, status: 'open' })
    .whereNull('assigned_to')
    .orderBy('id', 'desc')
    .first();
  if (!request) throw fail(404, 'Буцаах хүсэлт алга (хариуцагч оноосон хүсэлтийг буцаах боломжгүй)');

  await Requests.remove(request.id);
  logs.requests.info({ as: 'resident', ...(request.anonymous ? {} : { by: me.user.id, unit: me.unit.code }), requestId: request.id }, 'Хүсэлтээ буцаалаа');
  return request;
}

async function entranceOf(audience) {
  if (audience === undefined || audience === null || String(audience) === 'all') return null;
  var entrance = (await Entrances.list()).find(function (e) { return String(e.number) === String(audience); });
  if (!entrance) throw fail(400, 'Ийм орц алга');
  return entrance;
}

async function createAnnouncement(adminId, input) {
  var title = String(input.title || '').trim();
  var body = String(input.body || '').trim();
  if (!title) throw fail(400, 'Гарчгаа оруулна уу');
  if (!body) throw fail(400, 'Агуулгаа оруулна уу');
  if (title.length > 150) throw fail(400, 'Гарчиг 150 тэмдэгтээс ихгүй');

  var entrance = await entranceOf(input.audience);
  var meeting = input.meeting;
  if (meeting && !(meeting.starts_at && meeting.ends_at && meeting.ends_at > meeting.starts_at)) {
    throw fail(400, 'Хурлын эхлэх, дуусах цагаа зөв оруулна уу');
  }
  var meetingId = meeting
    ? (await Meetings.create({
      title: title,
      description: body,
      starts_at: String(meeting.starts_at),
      ends_at: String(meeting.ends_at),
      entrance_id: entrance ? entrance.id : null,
      created_by: adminId,
    })).id
    : null;

  var post = await Announcements.create({
    meeting_id: meetingId,
    created_by: adminId,
    title: title,
    body: body,
    entrance_id: entrance ? entrance.id : null,
    sms: Boolean(input.sms),
    important: Boolean(input.important),
  });
  logs.announcements.info({ by: adminId, announcementId: post.id, meetingId: meetingId, entrance: entrance ? entrance.number : 'all', sms: Boolean(input.sms), important: Boolean(input.important) }, 'Зарлал нийтэллээ');
  return post;
}

async function undoAnnouncement(adminId) {
  var post = await db('announcements')
    .where({ created_by: adminId })
    .where('created_at', '>=', hoursAgo(UNDO_HOURS))
    .orderBy('id', 'desc')
    .first();
  if (!post) throw fail(404, 'Сүүлийн ' + UNDO_HOURS + ' цагт таны нийтэлсэн зарлал алга');

  await Announcements.remove(post.id);
  if (post.meeting_id) await Meetings.remove(post.meeting_id);
  logs.announcements.info({ by: adminId, announcementId: post.id, meetingId: post.meeting_id }, 'Зарлалыг буцаалаа');
  return post;
}

async function createPoll(adminId, input) {
  var title = String(input.title || '').trim();
  var endsAt = time.parseLocal(input.ends_at);
  var threshold = input.threshold_percent === undefined ? 50 : Number(input.threshold_percent);
  var options = (Array.isArray(input.options) ? input.options : [])
    .map(function (o) { return String(o).trim(); })
    .filter(Boolean);

  if (!title) throw fail(400, 'Гарчгаа оруулна уу');
  if (isNaN(endsAt) || endsAt <= new Date()) throw fail(400, 'Дуусах хугацаа ирээдүйд байх ёстой');
  if (options.length < 2) throw fail(400, 'Хамгийн багадаа 2 сонголт оруулна уу');
  if (options.length > 10) throw fail(400, 'Хамгийн ихдээ 10 сонголт');
  if (new Set(options).size !== options.length) throw fail(400, 'Ижил сонголт давхардсан байна');
  var entrance = await entranceOf(input.audience);
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) throw fail(400, 'Босго 0–100% байна');

  var poll = await Polls.createWithOptions({
    created_by: adminId,
    title: title,
    description: String(input.description || '').trim() || null,
    threshold_percent: threshold,
    entrance_id: entrance ? entrance.id : null,
    ends_at: endsAt,
  }, options);
  logs.polls.info({ by: adminId, pollId: poll.id, options: options.length, threshold: threshold, endsAt: endsAt.toISOString() }, 'Санал хураалт үүсгэлээ');
  return poll;
}

async function undoPoll(adminId) {
  var poll = await db('polls')
    .where({ created_by: adminId })
    .where('created_at', '>=', hoursAgo(UNDO_HOURS))
    .orderBy('id', 'desc')
    .first();
  if (!poll) throw fail(404, 'Сүүлийн ' + UNDO_HOURS + ' цагт таны үүсгэсэн санал хураалт алга');
  if ((await Polls.voteStats(poll.id)).votes > 0) throw fail(400, 'Санал өгсөн хүн байгаа тул буцаах боломжгүй');

  await Polls.remove(poll.id);
  logs.polls.info({ by: adminId, pollId: poll.id }, 'Санал хураалтыг буцаалаа');
  return poll;
}

async function updateRequest(adminId, id, input) {
  var request = await Requests.find(id);
  if (!request) throw fail(404, 'Хүсэлт олдсонгүй');

  var hasStatus = input.status !== undefined;
  var hasAssignee = input.assigned_to !== undefined;
  if (!hasStatus && !hasAssignee) throw fail(400, 'status эсвэл assigned_to-ийн аль нэгийг өгнө үү');
  if (hasStatus && !REQUEST_STATUSES.includes(input.status)) throw fail(400, 'Төлөв буруу байна');

  if (hasAssignee && input.assigned_to !== null) {
    var worker = await Admins.find(input.assigned_to);
    if (!worker || !worker.active) throw fail(400, 'Ийм ажилтан олдсонгүй');
    await Requests.update(request.id, { assigned_to: worker.id });
  } else if (hasAssignee) {
    await Requests.update(request.id, { assigned_to: null });
  }
  if (hasStatus) await Requests.setStatus(request.id, input.status);

  var updated = await Requests.find(request.id);
  logs.adminRequests.info({
    by: adminId,
    requestId: request.id,
    status: hasStatus ? { from: request.status, to: updated.status } : undefined,
    assignedTo: hasAssignee ? { from: request.assigned_to, to: updated.assigned_to } : undefined,
  }, 'Засварын хүсэлт шинэчиллээ');
  return { before: request, updated: updated };
}

async function vote(userId, pollId, optionId) {
  var poll = await Polls.find(pollId);
  var user = poll && poll.entrance_id ? await db('users as s').join('units as u', 'u.id', 's.unit_id').select('u.entrance_id').where('s.id', userId).first() : null;
  if (!poll || (poll.entrance_id && (!user || user.entrance_id !== poll.entrance_id))) throw fail(404, 'Санал хураалт олдсонгүй');

  var now = new Date();
  if (new Date(poll.starts_at) > now || new Date(poll.ends_at) <= now) {
    logs.news.warn({ by: userId, pollId: poll.id }, 'Идэвхгүй санал хураалтад санал өгөх оролдлого');
    throw fail(400, 'Санал хураалт идэвхгүй байна');
  }

  var result;
  try {
    result = await Polls.vote(poll.id, Number(optionId), userId);
  } catch (err) {
    if (isDuplicate(err)) throw fail(409, 'Танай тоот аль хэдийн санал өгсөн байна');
    throw err;
  }
  if (!result) {
    logs.news.warn({ by: userId, pollId: poll.id, optionId: optionId }, 'Буруу сонголтоор санал өгөх оролдлого');
    throw fail(400, 'Сонголт буруу байна');
  }
  logs.news.info({ as: 'resident', by: userId, pollId: poll.id }, 'Санал өглөө');
  return { ...result, my_option_id: Number(optionId) };
}

module.exports = {
  recordPayment, undoPayment, createRequest, undoRequest,
  createAnnouncement, undoAnnouncement, createPoll, undoPoll, updateRequest, vote,
  REQUEST_STATUSES,
};
