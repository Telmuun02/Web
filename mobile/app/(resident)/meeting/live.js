/**
 * Шууд хурал — /meeting/live (components/LiveRoute → LiveRoom). Хурал хуудасны "Хуралд нэгдэх"-ээс орно
 */
import LiveRoute from '../../../components/LiveRoute'

export default function Live() {
  return <LiveRoute host={false} />
}
