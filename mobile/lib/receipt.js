/**
 * Төлбөрийн баримт PDF (вэбийн resident/Pay.jsx-ийн printReceipt-тэй ижил агуулга) — expo-print HTML-ээс PDF үүсгэж,
 * expo-sharing-ээр хуваалцах цонх нээнэ (хадгалах, Messenger, имэйл…). Цаасан баримт тул өнгө нь theme биш, тогтмол.
 *
 * shareReceipt(payment, unit, user) - payment: { id, period, amount, method, paid_at }
 * escapeHtml(text) - (дотоод) HTML-д аюулгүй болгоно
 */
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { money, monthOf } from './format'

const methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' }

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

export async function shareReceipt(payment, unit, user) {
  const rows = [
    ['Баримтын дугаар', `P-${payment.id}`],
    ['Төлөгч', user.name],
    ['Тоот', `${unit.code} тоот`],
    ['Сар', `${monthOf(payment.period)}-р сарын хураамж`],
    ['Төлсөн огноо', String(payment.paid_at).slice(0, 16).replace('T', ' ')],
    ['Хэлбэр', methodNames[payment.method] ?? payment.method],
  ]
  const html = `<!doctype html><html lang="mn"><head><meta charset="utf-8">
<style>body{font-family:sans-serif;color:#1a1547;margin:32px}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 20px;color:#5b5775}
table{width:100%;border-collapse:collapse;font-size:14px}td{padding:8px 0;border-bottom:1px solid #e3e0ef}td:last-child{text-align:right;font-weight:600}
.total{display:flex;justify-content:space-between;margin-top:20px;font-size:18px;font-weight:800}</style></head><body>
<h1>СӨХ Hub — төлбөрийн баримт</h1><p>Энэхүү баримт нь төлбөр хүлээн авсныг баталгаажуулна.</p>
<table>${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>
<div class="total"><span>Нийт</span><span>${escapeHtml(money(payment.amount))}</span></div>
</body></html>`
  const { uri } = await Print.printToFileAsync({ html })
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Баримт P-${payment.id}` })
}
