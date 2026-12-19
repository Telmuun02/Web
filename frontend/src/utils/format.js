export const categoryNames = {
  plumbing: 'Сантехник',
  electrical: 'Цахилгаан',
  elevator: 'Лифт',
  cleaning: 'Цэвэрлэгээ',
  other: 'Бусад',
}

export const methodNames = { qpay: 'QPay', bank: 'Дансаар', cash: 'Бэлнээр', card: 'Картаар' }

export function requestNote(r) {
  if (r.stage === 'new') return 'СӨХ хүлээн авахыг хүлээж байна'
  if (r.stage === 'assigned') return `${r.assigned_name ?? 'Ажилтан'} хариуцлаа`
  if (r.stage === 'progress') return `Хийгдэж байна${r.assigned_name ? ` · ${r.assigned_name}` : ''}`
  return r.status === 'rejected' ? 'Татгалзсан' : 'Шийдэгдсэн'
}

export const positionNames = {
  chairman: 'Дарга',
  accountant: 'Нягтлан',
  technician: 'Засварчин',
  staff: 'Ажилтан',
}

export function dateTime(value) {
  return new Date(value).toLocaleString('en-GB', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export const expenseNames = {
  salary: 'Ажилчдын цалин',
  utilities: 'Нийтийн дулаан, ус',
  elevator: 'Лифтний үйлчилгээ',
  cleaning: 'Цэвэрлэгээ',
  electricity: 'Нийтийн цахилгаан',
  repair: 'Засвар үйлчилгээ',
  other: 'Бусад',
}

export function monthLabel(period) {
  const [year, month] = period.split('-')
  return `${year} оны ${Number(month)}-р сар`
}

export function million(n) {
  return (Number(n || 0) / 1000000).toFixed(1)
}

export function money(n) {
  return `${Number(n || 0).toLocaleString('en-US')}₮`
}

export function monthDay(value) {
  const d = new Date(value)
  return `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`
}

export function monthOf(value) {
  return new Date(value).getMonth() + 1
}

export function relativeDay(value) {
  const d = new Date(value)
  const today = new Date()
  const days = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000)
  if (days === 0) return 'Өнөөдөр'
  if (days === 1) return 'Өчигдөр'
  return monthDay(d)
}

export function daysUntil(value) {
  return Math.round((new Date(new Date(value).toDateString()) - new Date(new Date().toDateString())) / 86400000)
}

export function dueText(days) {
  if (days < 0) return `${-days} өдөр хэтэрсэн`
  return days === 0 ? 'Өнөөдөр сүүлийн өдөр' : `${days} өдөр үлдсэн`
}

export function clock(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function duration(s) {
  if (!s) return '—'
  const m = Math.floor(s / 60)
  return m ? `${m} мин ${String(s % 60).padStart(2, '0')} сек` : `${s} сек`
}
