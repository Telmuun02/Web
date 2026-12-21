/**
 * Онлайн хурлын үндсэн хэсэг.
 * Ашигладаг газрууд:
 * pages/admin/Meeting
 * pages/resident/Meeting
 */

import { useState } from 'react'
import LocalVideo from './LocalVideo'
import MeetingControls from './MeetingControls'
import HostStart from './HostStart'
import CallScreen from './CallScreen'
import Button from '../UI/Button'
import useLocalMedia from '../../hooks/useLocalMedia'
import useCall from '../../hooks/useCall'
import { t } from '../../i18n'
import './Meeting.css'

const scopeLabel = (entrance) => (entrance ? t('{0}-р орцны хурал', entrance) : t('Бүх байрны хурал'))
const noMeeting = <p className="meeting-none">{t('Одоогоор явагдаж буй хурал алга. Ажилтан хурал эхлүүлэхэд энд харагдана.')}</p>

export default function CallRoom({ host }) {
  const media = useLocalMedia()
  const call = useCall(media, host)
  const [setup, setSetup] = useState(null)
  const [lobby, setLobby] = useState(false)
  const error = media.error || call.error
  const alert = error && <p className="meeting-error" role="alert">{error}</p>

  function leave() {
    call.leave()
    if (host) setSetup(null)
  }

  function back() {
    media.stop()
    if (host) setSetup(null)
    else setLobby(false)
  }

  if (call.joined) {
    return <CallScreen title={call.title} media={media} call={call} host={host} onLeave={leave} />
  }

  if (host && !setup) {
    return (
      <div className="meeting-call">
        <HostStart onStart={setSetup} />
        {alert}
      </div>
    )
  }

  const meeting = host ? setup : call.live

  if (!host && !lobby) {
    return (
      <div className="meeting-call">
        {meeting ? (
          <button type="button" className="meeting-live meeting-live-card" onClick={() => setLobby(true)}>
            <span className="meeting-live-dot">{t('Хурал явагдаж байна')}</span>
            <b>{meeting.title}</b>
            <span>{scopeLabel(meeting.entrance)}</span>
            <span className="meeting-live-go">{t('Орох →')}</span>
          </button>
        ) : noMeeting}
        {alert}
      </div>
    )
  }

  return (
    <div className="meeting-call">
      {meeting ? (
        <div className="meeting-live">
          {!host && <span className="meeting-live-dot">{t('Хурал явагдаж байна')}</span>}
          <b>{meeting.title}</b>
          <span>{scopeLabel(meeting.entrance)}</span>
        </div>
      ) : noMeeting}
      <div className="meeting-room">
        {host && (
          <div className="meeting-grid">
            <LocalVideo stream={media.stream} on={!!media.video} />
          </div>
        )}
        <MeetingControls media={media} camera={!!host} />
      </div>
      <div className="meeting-actions">
        <Button variant="primary" disabled={!meeting} onClick={() => call.join(setup)}>{host ? t('Эхлүүлэх') : t('Нэгдэх')}</Button>
        <Button onClick={back}>{t('Буцах')}</Button>
      </div>
      {alert}
    </div>
  )
}
