/**
 * CallScreen — Zoom шиг дэлгэц дүүрэн хурлын цонх
 * Дээр: хурлын гарчиг, оролцогчийн тоо. Зүүн багана: оролцогчдын жагсаалт (нэрийн эхний үсэг, нэр, микрофоны төлөв).
 * Голд: СӨХ-ын даргын дүрс (камергүй бол профайл). Баруун: хурлын чат. Утсан дээр дээрээс доош: дарга, оролцогчид, чат. Доор: 🎤, 📷 (зөвхөн дарга), ⏺ бичлэг (зөвхөн дарга — useMeetingRecorder, хугацаатай), 🔊 (бусдын дууг хаах) ба улаан "Дуусгах"/"Гарах" товч.
 * Props: title, media (useLocalMedia), call (useCall), host (би дарга эсэх), onLeave
 *
 * Avatar({ name }) - нэрийн эхний үсэгтэй дугуй
 * Person({ name, unit, mic, host }) - жагсаалтын нэг мөр: дугуй, нэр, тоот (эсвэл 'СӨХ-ын дарга'), микрофоны дүрс
 * RemoteAudio({ stream, muted }) - оршин суугчийн дууг тоглуулна (дэлгэцэнд харагдахгүй)
 * mmss(s) - секундыг 03:12 хэлбэрт
 */

import { useEffect, useRef, useState } from 'react'
import CallEndOutlined from '@mui/icons-material/CallEndOutlined'
import VolumeUpOutlined from '@mui/icons-material/VolumeUpOutlined'
import VolumeOffOutlined from '@mui/icons-material/VolumeOffOutlined'
import MicOutlined from '@mui/icons-material/MicOutlined'
import MicOffOutlined from '@mui/icons-material/MicOffOutlined'
import FiberManualRecord from '@mui/icons-material/FiberManualRecord'
import useMeetingRecorder from '../../hooks/useMeetingRecorder'
import LocalVideo from './LocalVideo'
import RemoteVideo from './RemoteVideo'
import MeetingControls from './MeetingControls'
import MeetingChat from './MeetingChat'
import './Meeting.css'

function Avatar({ name }) {
  return <span className="call-avatar" aria-hidden="true">{(name || '?').trim()[0]}</span>
}

function Person({ name, unit, mic, host }) {
  return (
    <li className="call-person">
      <Avatar name={name} />
      <span>{name}{host ? <small>СӨХ-ын дарга</small> : unit && <small>{unit} тоот</small>}</span>
      {mic ? <MicOutlined aria-label="Микрофон асаалттай" /> : <MicOffOutlined aria-label="Микрофон унтраалттай" />}
    </li>
  )
}

function RemoteAudio({ stream, muted }) {
  const ref = useRef(null)

  useEffect(() => {
    ref.current.srcObject = stream
  }, [stream])

  return <audio ref={ref} autoPlay muted={muted} />
}

function mmss(s) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function CallScreen({ title, media, call, host, onLeave }) {
  const [muted, setMuted] = useState(false)
  const rec = useMeetingRecorder({ title, media, call })
  const others = [...call.people].sort((a, b) => b.host - a.host)
  const chief = others.find((p) => p.host)

  return (
    <div className="call" role="dialog" aria-label={title}>
      <header className="call-top">
        <b>{title}</b>
        <span>{others.length + 1} оролцогч</span>
      </header>

      <div className="call-body">
        <ul className="call-people" aria-label="Оролцогчид">
          <Person name={(call.me?.name ?? '') + ' (Та)'} unit={call.me?.unit} mic={!!media.audio} host={host} />
          {others.map((p) => <Person key={p.id} name={p.name} unit={p.unit} mic={p.mic} host={p.host} />)}
        </ul>

        <div className="call-stage">
          <div className="call-tile">
            {host && <LocalVideo stream={media.stream} on={!!media.video} />}
            {chief && (
              <RemoteVideo stream={chief.stream} muted={muted} on={chief.cam}>
                <Avatar name={chief.name} />
              </RemoteVideo>
            )}
            {!host && !chief && <div className="meeting-stage" />}
          </div>
          {others.filter((p) => !p.host).map((p) => <RemoteAudio key={p.id} stream={p.stream} muted={muted} />)}
        </div>

        <MeetingChat messages={call.messages} me={call.me} onSend={call.sendChat} />
      </div>

      <footer className="call-bar">
        <MeetingControls media={media} camera={!!host} className="meeting-controls-row">
          {host && (
            <button
              type="button"
              className={rec.recording ? 'meeting-icon meeting-rec on' : 'meeting-icon meeting-rec'}
              aria-pressed={rec.recording}
              aria-label={rec.recording ? 'Бичлэг зогсоох' : 'Бичиж эхлэх'}
              title={rec.error || undefined}
              onClick={rec.recording ? rec.stop : rec.start}
            >
              <FiberManualRecord />
              {rec.recording && <span>{mmss(rec.seconds)}</span>}
            </button>
          )}
          <button type="button" className="meeting-icon" aria-label={muted ? 'Дуу нээх' : 'Дуу хаах'} aria-pressed={!muted} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeOffOutlined /> : <VolumeUpOutlined />}
          </button>
          <button type="button" className="meeting-icon meeting-leave" aria-label={host ? 'Хурал дуусгах' : 'Хурлаас гарах'} onClick={() => { rec.stop(); onLeave() }}>
            <CallEndOutlined />
          </button>
        </MeetingControls>
      </footer>
    </div>
  )
}
