/**
 * Оршин суугчийн толгой хэсэг.
 * Ашигладаг газрууд:
 * components/resident/ResidentLayout
 */

import { NavLink } from 'react-router-dom'
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined'
import Brand from '../App/Brand'
import NotificationBell from '../Notifications/NotificationBell'
import LangToggle from '../App/LangToggle'
import ThemeToggle from '../../theme/ThemeToggle'
import { isNewYear } from '../../utils/season'
import { t, ts } from '../../i18n'
import './ResidentHeader.css'

const notifyLive = ['announcements', 'polls', 'meetings', 'requests', 'invoices']

const menuItems = [
  { path: '/', label: t('Нүүр') },
  { path: '/pay', label: t('Төлбөр', true) },
  { path: '/transparency', label: t('Шилэн данс') },
  { path: '/requests', label: t('Хүсэлт') },
  { path: '/meeting', label: t('Хурал') },
  { path: '/news', label: t('Зарлал', true) },
  { path: '/cameras', label: t('Камер') },
  { path: '/chat', label: t('Чат') },
]

export default function ResidentHeader({ user }) {
  return (
    <header className="res-header">
      <div className="res-header-inner">
        <Brand showSub={false} hat={isNewYear()} />

        <nav className="res-nav" aria-label={t('Үндсэн цэс')}>
          {menuItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/'} className="res-nav-link">
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="res-header-actions">
          <LangToggle className="res-icon-btn" />

          <ThemeToggle className="res-icon-btn" />

          <NotificationBell url="/resident/notifications" live={notifyLive} className="res-bell" countClassName="res-bell-count">
            <NotificationsNoneOutlined sx={{ fontSize: 22 }} />
          </NotificationBell>

          <NavLink to="/profile" className="res-profile">
            <span className="res-avatar" aria-hidden="true">{user.name?.match(/^\d+-\d+/)?.[0] ?? user.name?.[0]?.toUpperCase()}</span>
            <span className="res-profile-name">{ts(user.name)}</span>
          </NavLink>
        </div>
      </div>
    </header>
  )
}
