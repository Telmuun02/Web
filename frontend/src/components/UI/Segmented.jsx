/**
 * Хэд хэдэн сонголтоос нэгийг сонгох товчнууд.
 * Ашигладаг газрууд:
 * components/Meeting/HostStart
 * pages/Login
 * pages/admin/Announcements
 * pages/resident/Room
 * pages/super/Audit
 * pages/super/Logs
 */

import './Segmented.css'

export default function Segmented({ options, value, onChange, label, variant = 'fill' }) {
  return (
    <div className={`ui-segmented ${variant}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'ui-segment active' : 'ui-segment'}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.note && <span className="ui-segment-note"> · {o.note}</span>}
        </button>
      ))}
    </div>
  )
}
