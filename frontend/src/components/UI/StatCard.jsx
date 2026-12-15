/**
 * Тоон үзүүлэлтийн карт.
 * Ашигладаг газрууд:
 * pages/admin/Reports
 * pages/admin/Units
 * pages/resident/Transparency
 * pages/super/Dashboard
 */

import './StatCard.css'

export default function StatCard({ label, value, suffix, note, tone }) {
  return (
    <div className={tone ? `ui-stat ${tone}` : 'ui-stat'}>
      <span className="ui-stat-label">{label}</span>
      <span className="ui-stat-value">
        {value}
        {suffix && <span className="ui-stat-suffix"> {suffix}</span>}
      </span>
      {note && <span className="ui-stat-note">{note}</span>}
    </div>
  )
}
