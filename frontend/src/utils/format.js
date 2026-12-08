/**
 * Backend-ээс ирсэн тоо, огноог дэлгэцэнд харуулах жижиг функцүүд (оршин суугчийн хуудсууд)
 * 85000 → '85,000₮'; duration(725) → '12 мин 05 сек' (хурлын бичлэг)
 * monthLabel('2026-11-01') → '2026 оны 11-р сар'; million(7200000) → '7.2' (Тайлан, Шилэн данс)
 * expenseNames - зарлагын ангиллын нэр (DB-ийн expenses.category)
 * positionNames - ажилтны албан тушаалын нэр (DB-ийн admins.position)
 * dateTime('2026-12-08 09:48:00') → '08/12, 09:48'
 */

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
  return (n / 1000000).toFixed(1)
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

export function duration(s) {
  if (!s) return '—'
  const m = Math.floor(s / 60)
  return m ? `${m} мин ${String(s % 60).padStart(2, '0')} сек` : `${s} сек`
}
