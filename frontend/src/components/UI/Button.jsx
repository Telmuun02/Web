/**
 * Товч.
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 * components/Meeting/HostStart
 * components/UI/Pager
 * components/admin/PayDrawer
 * pages/Landing
 * pages/admin/Announcements
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 * pages/resident/Cameras
 * pages/resident/Pay
 * pages/resident/Profile
 * pages/resident/Room
 * pages/super/Admins
 * pages/super/Dashboard
 * pages/super/Logs
 * pages/super/Profile
 */

import './Button.css'

export default function Button({ as: Tag = 'button', variant = 'outline', size, className = '', children, ...props }) {
  const classes = ['ui-btn', variant, size, className].filter(Boolean).join(' ')
  const type = Tag === 'button' ? 'button' : undefined

  return (
    <Tag type={type} className={classes} {...props}>
      {children}
    </Tag>
  )
}
