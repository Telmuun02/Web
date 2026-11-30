/**
 * RecordingList — хурлын хуудасны доорх "Хурлын бичлэгүүд": огноо, сэдэв, үргэлжлэх хугацаа, хэмжээ. Мөр дээр дарвал үзэх хуудас руу.
 * GET /api/admin/recordings → { recordings: [{ id, title, size, duration, created_at, admin_name }] } — 20 сек тутам шинэчилнэ (хурал дууссаны дараа шинэ бичлэг гарна)
 */

import { Link } from 'react-router-dom'
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded'
import Card from '../UI/Card'
import useApi from '../../hooks/useApi'
import { duration } from '../../utils/format'
import './Meeting.css'

export default function RecordingList() {
  const { data, error } = useApi('/admin/recordings', null, { refreshEvery: 20 })
  const list = data?.recordings ?? []

  return (
    <Card title="Хурлын бичлэгүүд" sub="Хурлын үеэр ⏺ товчоор бичсэн">
      {error && <p role="alert">{error}</p>}
      {data && list.length === 0 && <p className="dim">Бичлэг алга</p>}
      <ul className="rec-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/meeting/recordings/${r.id}`}>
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
