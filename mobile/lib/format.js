/**
 * Тоо, огноог дэлгэцэнд харуулах жижиг функцүүд (вэбийн utils/format.js-ийн хуулбар)
 * 85000 → '85,000₮'; monthDay → '11/25'; relativeDay → 'Өнөөдөр' | 'Өчигдөр' | '11/25'; duration(725) → '12 мин 05 сек'; dateTime → '11/25 14:05'
 */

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

export function dateTime(value) {
  const d = new Date(value)
  return `${monthDay(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function duration(s) {
  if (!s) return '—'
  const m = Math.floor(s / 60)
  return m ? `${m} мин ${String(s % 60).padStart(2, '0')} сек` : `${s} сек`
}
