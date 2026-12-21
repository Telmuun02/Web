/**
 * Хуудасны дээд талын «ШУУД» мөр.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 */

import { useState } from 'react'
import useApi from '../../hooks/useApi'
import useNow from '../../hooks/useNow'
import { t, ts } from '../../i18n'
import './LiveBar.css'

const EVENT_MS = 6000

const tables = {
  invoices: ['invoices', 'payments'],
  requests: ['requests'],
  polls: ['polls', 'poll_votes'],
  units: ['units', 'users'],
  announcements: ['announcements'],
  reports: ['payments', 'expenses', 'invoices'],
  settings: ['admins'],
  profile: ['payments', 'announcements', 'polls'],
}

export default function LiveBar({ page }) {
  const { data } = useApi(`/admin/live/${page}`, null, { fallback: { stats: [], events: [] }, live: tables[page] })
  const { stats, events } = data
  const [start] = useState(() => Date.now())
  const now = useNow()
  const index = events.length ? Math.floor((now - start) / EVENT_MS) % events.length : 0

  return (
    <section className="live-bar" aria-label={t('Шууд мэдээлэл')}>
      <span className="live-bar-clock">
        <span className="live-bar-dot" aria-hidden="true" />
        <span data-no-flash>{t('ШУУД · {0}', new Date(now).toLocaleTimeString('en-GB'))}</span>
      </span>

      {stats.map((s) => (
        <span key={s.label} className="live-bar-stat">
          <span className="live-bar-label">{ts(s.label)}</span>
          <span className={s.tone ? `live-bar-value ${s.tone}` : 'live-bar-value'}>{ts(s.value)}</span>
        </span>
      ))}

      {events.length > 0 && <span key={index} className="live-bar-event">{ts(events[index])}</span>}
    </section>
  )
}
