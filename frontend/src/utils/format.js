import { t } from '../i18n'

export const categoryNames = {
  plumbing: t('Сантехник'),
  electrical: t('Цахилгаан'),
  elevator: t('Лифт'),
  cleaning: t('Цэвэрлэгээ'),
  other: t('Бусад'),
}

export const methodNames = { qpay: 'QPay', bank: t('Дансаар'), cash: t('Бэлнээр'), card: t('Картаар') }

export function requestNote(r) {
  if (r.stage === 'new') return t('СӨХ хүлээн авахыг хүлээж байна')
  if (r.stage === 'assigned') return t('{0} хариуцлаа', r.assigned_name ?? t('Ажилтан'))
  if (r.stage === 'progress') return t('Хийгдэж байна{0}', r.assigned_name ? ` · ${r.assigned_name}` : '')
  return r.status === 'rejected' ? t('Татгалзсан') : t('Шийдэгдсэн')
}

export const positionNames = {
  chairman: t('Дарга'),
  accountant: t('Нягтлан'),
  technician: t('Засварчин'),
  staff: t('Ажилтан'),
}

export function dateTime(value) {
  return new Date(value).toLocaleString('en-GB', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export const expenseNames = {
  salary: t('Ажилчдын цалин'),
  utilities: t('Нийтийн дулаан, ус'),
  elevator: t('Лифтний үйлчилгээ'),
  cleaning: t('Цэвэрлэгээ'),
  electricity: t('Нийтийн цахилгаан'),
  repair: t('Засвар үйлчилгээ'),
  other: t('Бусад'),
}

export function monthLabel(period) {
  const [year, month] = period.split('-')
  return t('{0} оны {1}-р сар', year, Number(month))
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
  if (days === 0) return t('Өнөөдөр')
  if (days === 1) return t('Өчигдөр')
  return monthDay(d)
}

export function daysUntil(value) {
  return Math.round((new Date(new Date(value).toDateString()) - new Date(new Date().toDateString())) / 86400000)
}

export function dueText(days) {
  if (days < 0) return t('{0} өдөр хэтэрсэн', -days)
  return days === 0 ? t('Өнөөдөр сүүлийн өдөр') : t('{0} өдөр үлдсэн', days)
}

export function clock(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function duration(s) {
  if (!s) return '—'
  const m = Math.floor(s / 60)
  return m ? t('{0} мин {1} сек', m, String(s % 60).padStart(2, '0')) : t('{0} сек', s)
}
