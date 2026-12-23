var { Invoices, Payments, Units, Buildings } = require('../../db/models');
var { currentResident, noUnit } = require('./helpers');
var QPay = require('../../lib/qpay');
var { isDuplicate } = require('../../db/errors');
var log = require('../../lib/logger').child({ module: 'user/pay' });

async function summary(me) {
  var [invoice, invoices, windows, history, building] = await Promise.all([
    Invoices.currentForUnit(me.unit.id),
    Invoices.forUnit(me.unit.id),
    Invoices.entranceMonth(me.unit.entrance_id),
    Payments.forUnit(me.unit.id, 12),
    Buildings.forEntrance(me.unit.entrance_id),
  ]);

  var debt = invoices
    .filter(function (i) { return i.status !== 'paid' && (!invoice || i.id !== invoice.id); })
    .reduce(function (sum, i) { return sum + i.amount - Number(i.paid); }, 0);

  return {
    unit: { code: me.unit.code, entrance: me.unit.entrance, area_m2: me.unit.area_m2 ? Number(me.unit.area_m2) : null },
    invoice: invoice || null,
    debt: debt,
    entrance_light: {
      units: windows.length,
      paid: windows.filter(function (w) { return w.paid; }).length,
    },
    history: history,
    bank: building && building.bank_account
      ? { name: building.bank_name, account: building.bank_account, receiver: building.bank_receiver, reference: me.unit.code + ' тоот' }
      : null,
  };
}

async function show(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var data = await summary(me);
  if (!data.invoice) log.warn({ id: me.user.id, unit: me.unit.code }, 'Энэ сарын нэхэмжлэл үүсээгүй байна');
  log.debug({ id: me.user.id, unit: me.unit.code, debt: data.debt }, 'Төлбөр хуудас');

  res.json(data);
}

async function pay(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var invoice = await Invoices.currentForUnit(me.unit.id);
  if (!invoice) return res.status(404).json({ error: 'Энэ сарын нэхэмжлэл үүсээгүй байна' });

  var left = invoice.amount - invoice.paid;
  if (left <= 0) return res.status(409).json({ error: 'Энэ сарын төлбөр аль хэдийн төлөгдсөн байна' });

  await Payments.record(invoice.id, {
    amount: left,
    method: 'qpay',
    paid_at: new Date(),
    note: 'Демо QPay төлбөр (оршин суугч өөрөө)',
    recorded_by: null,
  });

  log.info({ as: 'resident', by: me.user.id, unit: me.unit.code, invoiceId: invoice.id, amount: left }, 'Демо QPay төлбөр');
  await paidResponse(me, res);
}

async function paidResponse(me, res) {
  var after = await Units.find(me.unit.id);
  var data = await summary(me);
  res.status(201).json({ ...data, stars: after.stars, starsAdded: after.stars - me.unit.stars });
}

async function settle(invoice) {
  var rows = await QPay.paidRows(invoice.qpay_invoice_id);
  for (var row of rows) {
    try {
      await Payments.record(invoice.id, {
        amount: Math.round(Number(row.payment_amount)),
        method: 'qpay',
        paid_at: new Date(),
        note: 'QPay',
        recorded_by: null,
        qpay_payment_id: String(row.payment_id),
      });
      log.info({ invoiceId: invoice.id, paymentId: row.payment_id, amount: row.payment_amount }, 'QPay төлбөр орлоо');
    } catch (err) {
      if (!isDuplicate(err)) throw err;
    }
  }
}

async function qpayCreate(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var invoice = await Invoices.currentForUnit(me.unit.id);
  if (!invoice) return res.status(404).json({ error: 'Энэ сарын нэхэмжлэл үүсээгүй байна' });
  var left = invoice.amount - invoice.paid;
  if (left <= 0) return res.status(409).json({ error: 'Энэ сарын төлбөр аль хэдийн төлөгдсөн байна' });

  try {
    var callbackUrl = 'https://' + req.get('host') + '/api/qpay/callback?invoice=' + invoice.id;
    var qpay = await QPay.createInvoice(invoice, me.unit, left, callbackUrl);
    await Invoices.update(invoice.id, { qpay_invoice_id: qpay.invoice_id });
    res.json({ qr_image: qpay.qr_image, urls: qpay.urls || [], amount: left });
  } catch (err) {
    log.error({ err: err.message, unit: me.unit.code }, 'QPay нэхэмжлэл үүссэнгүй');
    res.status(502).json({ error: 'QPay түр ажиллахгүй байна. Дараа дахин оролдоно уу' });
  }
}

async function qpayCheck(req, res) {
  var me = await currentResident(req);
  if (!me || !me.unit) return noUnit(req, res);

  var invoice = await Invoices.currentForUnit(me.unit.id);
  if (!invoice || !invoice.qpay_invoice_id) return res.json({ paid: false });

  try {
    await settle(invoice);
  } catch (err) {
    log.error({ err: err.message, unit: me.unit.code }, 'QPay шалгалт амжилтгүй');
    return res.status(502).json({ error: 'QPay түр ажиллахгүй байна. Дараа дахин оролдоно уу' });
  }

  var fresh = await Invoices.currentForUnit(me.unit.id);
  if (fresh.status !== 'paid') return res.json({ paid: false });
  await paidResponse(me, res);
}

async function qpayCallback(req, res) {
  var invoice = await Invoices.find(Number(req.query.invoice));
  if (invoice && invoice.qpay_invoice_id) {
    await settle(invoice).catch(function (err) {
      log.error({ err: err.message, invoiceId: invoice.id }, 'QPay callback амжилтгүй');
    });
  }
  res.json({ ok: true });
}

module.exports = { show, pay, qpayCreate, qpayCheck, qpayCallback };
