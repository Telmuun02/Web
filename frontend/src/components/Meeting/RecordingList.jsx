/**
 * Хурлын бичлэгүүдийн жагсаалт.
 * Ашигладаг газрууд:
 * pages/admin/Meeting
 * pages/resident/Meeting
 * pages/admin/Recording
 */

import { Link } from 'react-router-dom'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import Card from '../UI/Card'
import useApi from '../../hooks/useApi'
import { clock, relativeDay } from '../../utils/format'
import { t } from '../../i18n'
import './Meeting.css'

export default function RecordingList({ side = 'admin', except }) {
  const { data, error } = useApi(`/${side}/recordings`, null, { live: ['recordings'] })
  const base = side === 'admin' ? '/admin/meeting' : '/meeting'
  const list = (data?.recordings ?? []).filter((r) => r.id !== except)

  return (
    <Card title={except ? t('Бусад бичлэг') : t('Хурлын бичлэгүүд')}>
      {error && <p role="alert">{error}</p>}
      {data && list.length === 0 && <p className="dim">{t('Бичлэг алга')}</p>}
      <ul className="rec-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`${base}/recordings/${r.id}`}>
              <span className="rec-thumb">
                <video src={`/api/${side}/recordings/${r.id}/file#t=1`} preload="metadata" muted tabIndex={-1} aria-hidden="true" />
                <PlayArrowRounded aria-hidden="true" sx={{ fontSize: 40 }} />
                {r.duration && <span className="rec-time">{clock(r.duration)}</span>}
              </span>
              <span className="rec-info">
                <span className="rec-title">{r.title}</span>
                {r.admin_name && <span>{r.admin_name}</span>}
                <span>{relativeDay(r.created_at)} · {r.created_at.slice(11, 16)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
