/**
 * Шошготой талбар (input, select-ийг ороож өгнө).
 * Ашигладаг газрууд:
 * components/admin/PayDrawer
 * pages/admin/Announcements
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 * pages/resident/Requests
 * pages/super/Logs
 * pages/super/Profile
 */

import './Field.css'

export default function Field({ label, className = '', children }) {
  return (
    <label className={`ui-field ${className}`.trim()}>
      {label}
      {children}
    </label>
  )
}
