import RoleTabs from '../../components/RoleTabs'

const pages = [
  { name: 'index', title: 'Самбар', icon: 'dashboard', header: false },
  { name: 'invoices', title: 'Төлбөр', icon: 'receipt-long', header: false },
  { name: 'requests', title: 'Хүсэлт', icon: 'build', header: false },
  { name: 'announcements', title: 'Зарлал', icon: 'campaign', header: false },
  { name: 'chat', title: 'Чат', icon: 'chat-bubble-outline', header: false },
  { name: 'menu', title: 'Цэс', icon: 'menu', header: false },
  { name: 'profile', title: 'Профайл' },
  { name: 'polls', title: 'Санал хураалт', header: false },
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
