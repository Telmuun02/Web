import RoleTabs from '../../components/RoleTabs'

const pages = [
  { name: 'home', title: 'Нүүр', icon: 'home', light: true },
  { name: 'requests', title: 'Хүсэлт', icon: 'build', light: true },
  { name: 'meeting', title: 'Хурал', icon: 'videocam', light: true },
  { name: 'news', title: 'Зарлал', icon: 'campaign', light: true },
  { name: 'chat', title: 'Чат', icon: 'chat-bubble-outline', header: false },
  { name: 'profile', title: 'Профайл', icon: 'person-outline', header: false },
  { name: 'pay', title: 'Төлбөр', light: true },
  { name: 'meeting/recordings/[id]', title: 'Хурлын бичлэг' },
  { name: 'meeting/live', title: 'Шууд хурал', full: true },
  { name: 'cameras', title: 'Камер', light: true },
  { name: 'room', title: 'Миний өрөө' },
  { name: 'assistant', title: 'AI туслах' },
]

export default function ResidentLayout() {
  return <RoleTabs role="user" pages={pages} />
}
