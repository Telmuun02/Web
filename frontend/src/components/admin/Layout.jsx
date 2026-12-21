/**
 * Ажилтны хуудсуудын хүрээ.
 * Ашигладаг газрууд:
 * App
 */

import { Outlet } from 'react-router-dom'
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined'
import Navbar from './Navbar'
import ChatWidget from '../Chat/ChatWidget'
import NotificationBell from '../Notifications/NotificationBell'
import LiveFlash from '../UI/LiveFlash'
import PaymentSound from './PaymentSound'
import './Layout.css'

const notifyLive = ['requests', 'payments', 'users', 'announcement_comments', 'poll_comments']

export default function Layout({ user, onLogout, onUserChange }) {
  return (
    <div className="layout">
      <Navbar user={user} onLogout={onLogout} />
      <main className="content">
        <Outlet context={{ user, onLogout, onUserChange }} />
      </main>

      {user.level !== 'super' && (
        <div className="bell-float">
          <NotificationBell url="/admin/notifications" live={notifyLive} className="bell-btn" countClassName="bell-count" up>
            <NotificationsNoneOutlined sx={{ fontSize: 24 }} />
          </NotificationBell>
        </div>
      )}
      {user.level !== 'super' && <ChatWidget userId={user.id} mode="admin" />}
      {user.level !== 'super' && <PaymentSound />}
      <LiveFlash />
    </div>
  )
}
