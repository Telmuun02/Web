import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import RecordingList from '../../components/Meeting/RecordingList'
import PageHeader from '../../components/UI/PageHeader'
import { duration } from '../../utils/format'
import useApi from '../../hooks/useApi'
import { t } from '../../i18n'
import './styles/Meeting.css'

export default function Recording({ side = 'admin' }) {
  const { id } = useParams()
  const { data, error } = useApi(`/${side}/recordings/${id}`)
  const rec = data?.recording
  const video = useRef(null)

  useEffect(() => {
    const key = (e) => {
      const v = video.current
      const step = { ArrowLeft: -5, ArrowRight: 5 }[e.key]
      if (!v || !step || e.target.closest('input, textarea, [contenteditable]')) return
      e.preventDefault()
      v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + step))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <div className="meeting">
      <PageHeader sub={rec ? `${rec.created_at.slice(0, 16).replace('T', ' ')} · ${duration(rec.duration)}` : t('Хурлын бичлэг')} title={rec?.title ?? t('Бичлэг')}>
        <Link to={side === 'admin' ? '/admin/meeting' : '/meeting'}>{t('Буцах')}</Link>
      </PageHeader>
      {error && <p role="alert">{error}</p>}
      {rec && (
        <div className="rec-watch">
          <video ref={video} className="rec-video" src={`/api/${side}/recordings/${id}/file`} controls autoPlay />
          <div className="rec-side"><RecordingList side={side} except={rec.id} /></div>
        </div>
      )}
    </div>
  )
}
