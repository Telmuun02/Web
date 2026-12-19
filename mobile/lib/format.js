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

export function isNewYear() {
  const today = new Date()
  const day = (today.getMonth() + 1) * 100 + today.getDate()
  return day >= 1215 || day <= 115
}

export function dateTime(value) {
  const d = new Date(value)
  return `${monthDay(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function duration(s) {
  if (!s) return '—'
  const m = Math.floor(s / 60)
  return m ? `${m} мин ${String(s % 60).padStart(2, '0')} сек` : `${s} сек`
}

export function ago(value) {
  const min = Math.floor((Date.now() - new Date(value)) / 60000)
  if (min < 1) return 'Дөнгөж сая'
  if (min < 60) return `${min} мин өмнө`
  if (min < 1440) return `${Math.floor(min / 60)} цагийн өмнө`
  return monthDay(value)
}
