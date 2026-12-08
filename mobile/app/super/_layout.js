/**
 * Супер админы хуудсууд (role 'admin', level 'super') — вэбийн /super/... замуудтай ижил.
 * Доод tab: Самбар, Админууд, Бүртгэл, Лог, Профайл
 */
import RoleTabs from '../../components/RoleTabs'

const pages = [
  { name: 'index', title: 'Самбар', icon: 'dashboard' },
  { name: 'staff', title: 'Админууд', icon: 'admin-panel-settings' },
  { name: 'audit', title: 'Бүртгэл', icon: 'history' },
  { name: 'logs', title: 'Лог', icon: 'terminal' },
  { name: 'profile', title: 'Профайл', icon: 'person' },
]

export default function SuperLayout() {
  return <RoleTabs role="admin" level="super" pages={pages} />
}
