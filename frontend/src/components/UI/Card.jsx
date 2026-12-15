/**
 * Хүрээтэй хайрцаг.
 * Ашигладаг газрууд:
 * components/Meeting/RecordingList
 * pages/admin/Announcements
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 * pages/resident/Transparency
 * pages/super/Admins
 * pages/super/Audit
 * pages/super/Dashboard
 * pages/super/Logs
 * pages/super/Profile
 */

import { useId } from 'react'
import './Card.css'

export default function Card({ as: Tag = 'section', title, sub, action, className = '', children, ...props }) {
  const titleId = useId()

  return (
    <Tag className={`ui-card ${className}`.trim()} aria-labelledby={title ? titleId : undefined} {...props}>
      {(title || action) && (
        <div className="ui-card-head">
          <div className="ui-card-title">
            {title && <h2 id={titleId}>{title}</h2>}
            {sub && <span className="ui-card-sub">{sub}</span>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Tag>
  )
}
