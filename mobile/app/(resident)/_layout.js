/**
 * Оршин суугчийн хуудсууд (role 'user') — вэбийн /... замуудтай ижил.
 * Доод tab (дизайнтай ижил): Нүүр, Хүсэлт, Хурал, Зарлал, Чат, Профайл; бусад нь нуугдмал (Төлбөр — Нүүрээс, бичлэг, шууд хурал, Камер, Өрөө, AI туслах)
 */
import RoleTabs from '../../components/RoleTabs'

const pages = [
  { name: 'home', title: 'Нүүр', icon: 'home', header: false },
  { name: 'requests', title: 'Хүсэлт', icon: 'build' },
  { name: 'meeting', title: 'Хурал', icon: 'videocam' },
  { name: 'news', title: 'Зарлал', icon: 'campaign' },
  { name: 'chat', title: 'Чат', icon: 'chat-bubble-outline' },
  { name: 'profile', title: 'Профайл', icon: 'person-outline' },
  { name: 'pay', title: 'Төлбөр' },
  { name: 'meeting/recordings/[id]', title: 'Хурлын бичлэг' },
  { name: 'meeting/live', title: 'Шууд хурал', full: true },
  { name: 'cameras', title: 'Камер' },
  { name: 'room', title: 'Миний өрөө' },
  { name: 'assistant', title: 'AI туслах' },
]

export default function ResidentLayout() {
  return <RoleTabs role="user" pages={pages} />
}
