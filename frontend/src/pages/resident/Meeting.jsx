import CallRoom from '../../components/Meeting/CallRoom'
import RecordingList from '../../components/Meeting/RecordingList'
import useApi from '../../hooks/useApi'
import { t } from '../../i18n'
import './styles/Meeting.css'

const weekdays = [t('Ням'), t('Даваа'), t('Мягмар'), t('Лхагва'), t('Пүрэв'), t('Баасан'), t('Бямба')]

function hhmm(d) {
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function MeetingCard({ meeting }) {
  const startsAt = new Date(meeting.starts_at)
  const endsAt = new Date(meeting.ends_at)

  return (
    <section className="mt-hero" aria-label={meeting.title}>
      <span className="mt-date">
        <span className="mt-date-month">{t('{0}-р сар', startsAt.getMonth() + 1)}</span>
        <span className="mt-date-day">{startsAt.getDate()}</span>
      </span>
      <div className="mt-hero-text">
        <span className="mt-soon">{startsAt <= new Date() ? t('Хурал явагдаж байна') : t('Удахгүй эхэлнэ')}</span>
        <h1>{meeting.title}</h1>
        <span className="mt-when">
          {t('{0}, {1}-р сарын {2} · {3}–{4} · {5}', weekdays[startsAt.getDay()], startsAt.getMonth() + 1, startsAt.getDate(), hhmm(startsAt), hhmm(endsAt), meeting.location)}
        </span>
      </div>
    </section>
  )
}

export default function Meeting() {
  const { data, error } = useApi('/resident/meeting', null, { fallback: null, live: ['meetings'] })

  if (error && !data) return <div className="res-meeting"><p role="alert">{error}</p></div>
  if (!data) return <div className="res-meeting"><p>{t('Ачааллаж байна…')}</p></div>

  return (
    <div className="res-meeting">
      <div className="mt-main">
        <CallRoom />
        {data.meetings.map((m) => <MeetingCard key={m.id} meeting={m} />)}
      </div>
      <div className="mt-recordings"><RecordingList side="resident" /></div>
    </div>
  )
}
