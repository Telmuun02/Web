/**
 * Түр гарч алга болох мэдэгдэл.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Requests
 * pages/admin/Units
 * pages/resident/News
 * pages/resident/Pay
 * pages/resident/Requests
 * pages/super/Profile
 */

import CheckOutlined from '@mui/icons-material/CheckOutlined'
import './Toast.css'

export default function Toast({ children }) {
  if (!children) return null

  return (
    <div className="ui-toast" role="status">
      <CheckOutlined sx={{ fontSize: 18 }} />
      {children}
    </div>
  )
}
