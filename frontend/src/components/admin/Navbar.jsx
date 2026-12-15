/**
 * Ажилтны цэс.
 * Ашигладаг газрууд:
 * components/admin/Layout
 */

import { NavLink, useLocation } from 'react-router-dom'
import Brand from '../App/Brand'
import NotificationBell from '../Notifications/NotificationBell'
import ThemeToggle from '../../theme/ThemeToggle'
import './Navbar.css'

import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined'
import BarChartOutlined from '@mui/icons-material/BarChartOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import ForumOutlined from '@mui/icons-material/ForumOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import HistoryOutlined from '@mui/icons-material/HistoryOutlined'
import HowToVoteOutlined from '@mui/icons-material/HowToVoteOutlined'
import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined'
import PeopleOutlined from '@mui/icons-material/PeopleOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import VideocamOutlined from '@mui/icons-material/VideocamOutlined'

const menuItems = [
  { path: '/admin', label: 'Самбар', icon: DashboardOutlined },
  { path: '/admin/invoices', label: 'Нэхэмжлэл ба төлбөр', icon: ReceiptLongOutlined },
  { path: '/admin/requests', label: 'Засварын хүсэлт', icon: BuildOutlined },
  { path: '/admin/announcements', label: 'Зарлал', icon: CampaignOutlined },
  { path: '/admin/polls', label: 'Санал хураалт', icon: HowToVoteOutlined },
  { path: '/admin/meeting', label: 'Хурал', icon: VideocamOutlined },
  { path: '/admin/chat', label: 'Чат', icon: ForumOutlined },
  { path: '/admin/units', label: 'Тоот ба оршин суугч', icon: PeopleOutlined },
  { path: '/admin/reports', label: 'Тайлан', icon: BarChartOutlined },
  { path: '/admin/settings', label: 'Тохиргоо', icon: SettingsOutlined },
]

const superItems = [
  { path: '/super', label: 'Хяналтын самбар', icon: DashboardOutlined },
  { path: '/super/staff', label: 'Админууд ба эрх', icon: AdminPanelSettingsOutlined },
  { path: '/super/audit', label: 'Үйлдлийн бүртгэл', icon: HistoryOutlined },
  { path: '/super/logs', label: 'Лог', icon: TerminalOutlined },
]

const iconSx = { fontSize: 18 }

const notifyLive = ['requests', 'payments', 'users', 'announcement_comments']

export default function Navbar({ user, onLogout }) {
  const onSuper = useLocation().pathname.startsWith('/super')
  const items = onSuper ? superItems : menuItems

  return (
    <nav className="sidebar" aria-label="Үндсэн цэс">
      <Brand />

      <NavLink to={onSuper ? '/super/profile' : '/admin/profile'} className="sidebar-profile" title={user.name}>
        <span className="avatar">{user.name?.[0]?.toUpperCase()}</span>
        <span className="sidebar-profile-text">
          <span className="sidebar-profile-name">{user.name}</span>
          <span className="sidebar-profile-role">{onSuper ? 'Супер админ' : 'Админ'}</span>
        </span>
      </NavLink>

      {!onSuper && (
        <NotificationBell url="/admin/notifications" live={notifyLive} className="sidebar-link sidebar-bell" countClassName="sidebar-badge" side>
          <NotificationsNoneOutlined sx={iconSx} />
          <span className="sidebar-label">Мэдэгдэл</span>
        </NotificationBell>
      )}

      {items.map((item) => (
        <NavLink key={item.path} to={item.path} end={item.path === '/admin' || item.path === '/super'} className="sidebar-link" title={item.label}>
          <item.icon sx={iconSx} />
          <span className="sidebar-label">{item.label}</span>
        </NavLink>
      ))}

      <ThemeToggle className="sidebar-link sidebar-theme" labelClassName="sidebar-label" />

      <button type="button" className="sidebar-link logout" onClick={onLogout} title="Гарах">
        <LogoutOutlined sx={iconSx} />
        <span className="sidebar-label">Гарах</span>
      </button>
    </nav>
  )
}
