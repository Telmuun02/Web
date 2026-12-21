/**
 * Ажилтны цэс.
 * Ашигладаг газрууд:
 * components/admin/Layout
 */

import { NavLink, useLocation } from 'react-router-dom'
import Brand from '../App/Brand'
import LangToggle from '../App/LangToggle'
import ThemeToggle from '../../theme/ThemeToggle'
import { t } from '../../i18n'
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
import PeopleOutlined from '@mui/icons-material/PeopleOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import VideocamOutlined from '@mui/icons-material/VideocamOutlined'

const menuItems = [
  { path: '/admin', label: t('Самбар'), icon: DashboardOutlined },
  { path: '/admin/invoices', label: t('Нэхэмжлэл ба төлбөр'), icon: ReceiptLongOutlined },
  { path: '/admin/requests', label: t('Засварын хүсэлт'), icon: BuildOutlined },
  { path: '/admin/announcements', label: t('Зарлал'), icon: CampaignOutlined },
  { path: '/admin/polls', label: t('Санал хураалт'), icon: HowToVoteOutlined },
  { path: '/admin/meeting', label: t('Хурал'), icon: VideocamOutlined },
  { path: '/admin/chat', label: t('Чат'), icon: ForumOutlined },
  { path: '/admin/units', label: t('Тоот ба оршин суугч'), icon: PeopleOutlined },
  { path: '/admin/reports', label: t('Тайлан'), icon: BarChartOutlined },
  { path: '/admin/settings', label: t('Тохиргоо'), icon: SettingsOutlined },
]

const superItems = [
  { path: '/super', label: t('Хяналтын самбар'), icon: DashboardOutlined },
  { path: '/super/staff', label: t('Админууд ба эрх'), icon: AdminPanelSettingsOutlined },
  { path: '/super/audit', label: t('Үйлдлийн бүртгэл'), icon: HistoryOutlined },
  { path: '/super/logs', label: t('Лог'), icon: TerminalOutlined },
]

const iconSx = { fontSize: 18 }

export default function Navbar({ user, onLogout }) {
  const onSuper = useLocation().pathname.startsWith('/super')
  const items = onSuper ? superItems : menuItems

  return (
    <nav className="sidebar" aria-label={t('Үндсэн цэс')}>
      <Brand showSub={false} />

      <NavLink to={onSuper ? '/super/profile' : '/admin/profile'} className="sidebar-profile" title={user.name}>
        <span className="avatar">{user.name?.[0]?.toUpperCase()}</span>
        <span className="sidebar-profile-text">
          <span className="sidebar-profile-name">{user.name}</span>
          <span className="sidebar-profile-role">{onSuper ? t('Супер админ') : t('Админ')}</span>
        </span>
      </NavLink>

      {items.map((item) => (
        <NavLink key={item.path} to={item.path} end={item.path === '/admin' || item.path === '/super'} className="sidebar-link" title={item.label}>
          <item.icon sx={iconSx} />
          <span className="sidebar-label">{item.label}</span>
        </NavLink>
      ))}

      <LangToggle className="sidebar-link sidebar-lang" labelClassName="sidebar-label" />
      <ThemeToggle className="sidebar-link sidebar-theme" labelClassName="sidebar-label" />

      <button type="button" className="sidebar-link logout" onClick={onLogout} title={t('Гарах')}>
        <LogoutOutlined sx={iconSx} />
        <span className="sidebar-label">{t('Гарах')}</span>
      </button>
    </nav>
  )
}
