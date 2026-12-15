/**
 * Явцын зураас.
 * Ашигладаг газрууд:
 * components/Feed/PollSummary
 * pages/admin/Polls
 * pages/admin/Reports
 * pages/resident/Home
 * pages/resident/News
 * pages/resident/Transparency
 */

import './ProgressBar.css'

export default function ProgressBar({ value, color = 'var(--accent)', track, size = 10, marker, label }) {
  const percent = Math.min(100, Math.max(0, value))

  return (
    <span
      className="ui-progress"
      style={{ height: size, background: track }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span className="ui-progress-fill" style={{ width: `${percent}%`, background: color }} />
      {marker != null && <span className="ui-progress-marker" style={{ left: `${marker}%` }} />}
    </span>
  )
}
