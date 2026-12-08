/**
 * enehuu file dotor bid navigation gee haruulah zamaar ajillaj baigaa uund
 * admin bolon user ees hamaarch ali ali item iig haruulahiig ni hiij baigaa
 * ingehdee roles deer ni admin bolon user gej uguh ba role oos ni hamaarch haragdah baidlaar hiih bolono
 * icon — MUI-ийн дүрсний компонент
 *
 * ene hesegt nav bar aa uusgeh ba <nav> ashiglah ni isActive ashiglahad amar bolgono
 * /super/... хуудсууд дээр супер админы цэс (superItems) гарна.
 * Супер админ /admin хуудсанд орохгүй тул /super дээр профайл нь /super/profile руу, мэдэгдлийн хонх (/api/admin/notifications) гарахгүй
 * Профайлын доор "Мэдэгдэл" — NotificationBell (GET /api/admin/notifications), жагсаалт sidebar-ийн хажууд нээгдэнэ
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
  { path: '/admin',               label: 'Самбар',             roles: ['admin', 'user'], icon: DashboardOutlined },
  { path: '/admin/invoices',      label: 'Нэхэмжлэл ба төлбөр', roles: ['admin', 'user'],         icon: ReceiptLongOutlined },
  { path: '/admin/requests',      label: 'Засварын хүсэлт',     roles: ['admin', 'user'], icon: BuildOutlined },
  { path: '/admin/announcements', label: 'Зарлал',              roles: ['admin', 'user'], icon: CampaignOutlined },
  { path: '/admin/polls',         label: 'Санал хураалт',       roles: ['admin', 'user'], icon: HowToVoteOutlined },
  { path: '/admin/meeting',       label: 'Хурал',               roles: ['admin'],         icon: VideocamOutlined },
  { path: '/admin/chat',          label: 'Чат',                 roles: ['admin', 'user'], icon: ForumOutlined },
  { path: '/admin/units',         label: 'Тоот ба оршин суугч', roles: ['admin'],         icon: PeopleOutlined },
  { path: '/admin/reports',       label: 'Тайлан',              roles: ['admin', 'user'],         icon: BarChartOutlined },
  { path: '/admin/settings',      label: 'Тохиргоо',            roles: ['admin'],         icon: SettingsOutlined },
]

const superItems = [
  { path: '/super',       label: 'Хяналтын самбар',  icon: DashboardOutlined },
  { path: '/super/staff', label: 'Админууд ба эрх',  icon: AdminPanelSettingsOutlined },
  { path: '/super/audit', label: 'Үйлдлийн бүртгэл', icon: HistoryOutlined },
  { path: '/super/logs',  label: 'Лог',              icon: TerminalOutlined },
]

const iconSx = { fontSize: 18 }

const notifyLive = ['requests', 'payments', 'users', 'announcement_comments']

export default function Navbar({ user, onLogout }) {
  const onSuper = useLocation().pathname.startsWith('/super')
  const visibleItems = onSuper ? superItems : menuItems.filter((item) =>
    item.roles.includes(user?.role)
  )

  return (
    <nav className="sidebar" aria-label="Үндсэн цэс">
      <Brand />

      {user && (
        <NavLink to={onSuper ? '/super/profile' : '/admin/profile'} className="sidebar-profile" title={user.name}>

          <span className="avatar">{user.name?.[0]?.toUpperCase()}</span>
          <span className="sidebar-profile-text">
            <span className="sidebar-profile-name">{user.name}</span>
            <span className="sidebar-profile-role">{onSuper ? 'Супер админ' : user.role === 'admin' ? 'Админ' : 'Оршин суугч'}</span>
          </span>
        </NavLink>
      )}

      {user && !onSuper && (
        <NotificationBell url="/admin/notifications" live={notifyLive} className="sidebar-link sidebar-bell" countClassName="sidebar-badge" side>
          <NotificationsNoneOutlined sx={iconSx} />
          <span className="sidebar-label">Мэдэгдэл</span>
        </NotificationBell>
      )}

      {visibleItems.map((item) => (
        <NavLink key={item.path} to={item.path} end={item.path === '/admin' || item.path === '/super'} className="sidebar-link" title={item.label}>
          <item.icon sx={iconSx} />
          <span className="sidebar-label">{item.label}</span>
        </NavLink>
      ))}

      <ThemeToggle className="sidebar-link sidebar-theme" labelClassName="sidebar-label" />

      {user && (
        <button className="sidebar-link logout" onClick={onLogout} title="Гарах">
          <LogoutOutlined sx={iconSx} />
          <span className="sidebar-label">Гарах</span>
        </button>
      )}
    </nav>
  )
}
