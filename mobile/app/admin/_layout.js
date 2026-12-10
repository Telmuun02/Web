/**
 * Ажилтны хуудсууд (role 'admin', level 'admin' — супер админ /super) — вэбийн /admin/... замуудтай ижил.
 * Доод tab (дизайнтай ижил): Самбар, Төлбөр, Хүсэлт, Зарлал, Чат, Цэс; бусад нь Цэсээс орно
 *   (Профайл, Санал асуулга, Хурал, бичлэг, шууд хурал, Тоотууд, Тайлан, Тохиргоо); AI туслах — Самбарын товчоос
 */
import RoleTabs from '../../components/RoleTabs'

const pages = [
  { name: 'index', title: 'Самбар', icon: 'dashboard' },
  { name: 'invoices', title: 'Төлбөр', icon: 'receipt-long' },
  { name: 'requests', title: 'Хүсэлт', icon: 'build' },
  { name: 'announcements', title: 'Зарлал', icon: 'campaign' },
  { name: 'chat', title: 'Чат', icon: 'chat-bubble-outline' },
  { name: 'menu', title: 'Цэс', icon: 'menu' },
  { name: 'profile', title: 'Профайл' },
  { name: 'polls', title: 'Санал асуулга' },
  { name: 'meeting', title: 'Хурал' },
  { name: 'meeting/recordings/[id]', title: 'Хурлын бичлэг' },
  { name: 'meeting/live', title: 'Шууд хурал', full: true },
  { name: 'units', title: 'Тоотууд' },
  { name: 'reports', title: 'Тайлан' },
  { name: 'settings', title: 'Тохиргоо' },
  { name: 'assistant', title: 'AI туслах' },
]

export default function AdminLayout() {
  return <RoleTabs role="admin" level="admin" pages={pages} />
}
