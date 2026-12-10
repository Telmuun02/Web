/**
 * RecordingList — хурлын хуудасны доорх "Хурлын бичлэгүүд": огноо, сэдэв, үргэлжлэх хугацаа, хэмжээ. Мөр дээр дарвал үзэх хуудас руу.
 * side — 'admin' (/admin/meeting) эсвэл 'resident' (/meeting): API ба үзэх хуудасны зам үүгээр солигдоно
 * GET /api/{side}/recordings → { recordings: [{ id, title, size, duration, created_at, admin_name }] } — бичлэг бэлэн болоход realtime-аар шинэчилнэ (migration 0030)
 */

import { Link } from 'react-router-dom'
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded'
import Card from '../UI/Card'
import useApi from '../../hooks/useApi'
import { duration } from '../../utils/format'
import './Meeting.css'

export default function RecordingList({ side = 'admin' }) {
  const { data, error } = useApi(`/${side}/recordings`, null, { live: ['recordings'] })
  const base = side === 'admin' ? '/admin/meeting' : '/meeting'
  const list = data?.recordings ?? []

  return (
    <Card title="Хурлын бичлэгүүд" sub="Хурлын үеэр ⏺ товчоор бичсэн">
      {error && <p role="alert">{error}</p>}
      {data && list.length === 0 && <p className="dim">Бичлэг алга</p>}
      <ul className="rec-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`${base}/recordings/${r.id}`}>
              <PlayCircleOutlineRounded aria-hidden="true" />
              <span className="rec-title">{r.title}</span>
              <span className="dim">{r.created_at.slice(0, 16).replace('T', ' ')}</span>
              <span className="dim">{duration(r.duration)}</span>
              <span className="dim">{(r.size / 1024 / 1024).toFixed(1)} MB</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
