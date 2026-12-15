/**
 * Жижиг өнгөт шошго.
 * Ашигладаг газрууд:
 * components/Feed/FeedPost
 * components/Feed/PollSummary
 * pages/admin/Announcements
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/super/Admins
 * pages/super/Audit
 * pages/super/Logs
 */

import './Badge.css'

export default function Badge({ tone = 'gray', small = false, children }) {
  return <span className={`ui-badge ${tone}${small ? ' small' : ''}`}>{children}</span>
}
