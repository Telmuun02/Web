/**
 * Хуудасны гарчиг.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/admin/Chat
 * pages/admin/Invoices
 * pages/admin/Meeting
 * pages/admin/Polls
 * pages/admin/Recording
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 * pages/resident/Cameras
 * pages/resident/News
 * pages/resident/Pay
 * pages/resident/Requests
 * pages/resident/Room
 * pages/resident/Transparency
 * pages/super/Admins
 * pages/super/Audit
 * pages/super/Dashboard
 * pages/super/Logs
 * pages/super/Profile
 */

import './PageHeader.css'

export default function PageHeader({ sub, title, note, children }) {
  return (
    <header className="ui-page-head">
      <div className="ui-page-title">
        {sub && <span className="ui-page-sub">{sub}</span>}
        <h1>{title}</h1>
        {note}
      </div>
      {children && <div className="ui-page-actions">{children}</div>}
    </header>
  )
}
