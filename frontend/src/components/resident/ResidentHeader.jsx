/**
 * Оршин суугчийн толгой хэсэг.
 * Ашигладаг газрууд:
 * components/resident/ResidentLayout
 */

import { NavLink } from 'react-router-dom'
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined'
import Brand from '../App/Brand'
import NotificationBell from '../Notifications/NotificationBell'
import ThemeToggle from '../../theme/ThemeToggle'
import { isNewYear } from '../../utils/season'
import './ResidentHeader.css'

const notifyLive = ['announcements', 'polls', 'meetings', 'requests', 'invoices']

const menuItems = [
  { path: '/', label: 'Нүүр' },
  { path: '/pay', label: 'Төлбөр' },
  { path: '/transparency', label: 'Шилэн данс' },
  { path: '/requests', label: 'Хүсэлт' },
  { path: '/meeting', label: 'Хурал' },
  { path: '/news', label: 'Зарлал' },
  { path: '/cameras', label: 'Камер' },
  { path: '/chat', label: 'Чат' },
]

export default function ResidentHeader({ user }) {
  return (
    <header className="res-header">
      <div className="res-header-inner">
        <Brand showSub={false} hat={isNewYear()} />

        <nav className="res-nav" aria-label="Үндсэн цэс">
          {menuItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/'} className="res-nav-link">
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="res-header-actions">
          <ThemeToggle className="res-icon-btn" />

          <NotificationBell url="/resident/notifications" live={notifyLive} className="res-bell" countClassName="res-bell-count">
            <NotificationsNoneOutlined sx={{ fontSize: 22 }} />
          </NotificationBell>

          <NavLink to="/profile" className="res-profile">
            <span className="res-avatar" aria-hidden="true">{user.name?.match(/^\d+-\d+/)?.[0] ?? user.name?.[0]?.toUpperCase()}</span>
            <span className="res-profile-name">{user.name}</span>
          </NavLink>
        </div>
      </div>
    </header>
  )
}
