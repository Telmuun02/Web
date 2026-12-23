async function request(path, headers, body) {
  var res = await fetch(process.env.QPAY_BASE_URL + path, { method: 'POST', headers: headers, body: body && JSON.stringify(body) });
  var data = await res.json().catch(function () { return {}; });
  if (!res.ok) throw new Error('QPay ' + path + ' ' + res.status + ': ' + (data.message || data.error || ''));
  return data;
}

async function call(path, body) {
  var basic = btoa(process.env.QPAY_USERNAME + ':' + process.env.QPAY_PASSWORD);
  var auth = await request('/v2/auth/token', { Authorization: 'Basic ' + basic });
  return request(path, { Authorization: 'Bearer ' + auth.access_token, 'Content-Type': 'application/json' }, body);
}

function createInvoice(invoice, unit, amount, callbackUrl) {
  return call('/v2/invoice', {
    invoice_code: process.env.QPAY_INVOICE_CODE,
    sender_invoice_no: String(invoice.id),
    invoice_receiver_code: unit.code,
    invoice_description: unit.code + ' тоот ' + invoice.period.slice(0, 7),
    amount: amount,
    callback_url: callbackUrl,
  });
}

async function paidRows(qpayInvoiceId) {
  var data = await call('/v2/payment/check', {
    object_type: 'INVOICE',
    object_id: qpayInvoiceId,
    offset: { page_number: 1, page_limit: 100 },
  });
  return (data.rows || []).filter(function (r) { return r.payment_status === 'PAID'; });
}

module.exports = { createInvoice, paidRows };
