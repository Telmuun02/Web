/**
 * Шууд хурал (хөтлөх) — /admin/meeting/live (components/LiveRoute → LiveRoom host). Хурал хуудасны "Хурал нээх"-ээс орно
 */
import LiveRoute from '../../../components/LiveRoute'

export default function AdminLive() {
  return <LiveRoute host />
}
