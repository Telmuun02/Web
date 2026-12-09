/**
 * CallScreen — дэлгэц дүүрэн шууд хурал (дизайны WebMeetingRoom — оршин суугч, AdminMeetingRoom — хөтлөгч)
 * Дээр: гарчиг, "● Шууд · mm:ss" (бичиж байвал "Бичиж байна"), хэлэлцэх асуудлын шар мөр (оршин суугч — GET /api/resident/meeting),
 *   оролцогчийн тоо. Зүүн: хөтлөгчийн том дүрс (16:9, камергүй бол нэрийн үсэг), доор нь оролцогчид хэсгээр (өөрөө — шар хүрээтэй, 7-оос олон бол "+N").
 * Баруун цагаан самбар — табууд: Чат (MeetingChat), Оролцогчид, Асуудал (байвал). Доор том товчнууд: Мик (MicLevel), Камер ба Бичлэг
 *   (зөвхөн хөтлөгч — useMeetingRecorder), Чанар (зөвхөн оршин суугч — Авто → 360p → 180p, call.setQuality), Дуу (бусдын дууг хаах), Гарах / Дуусгах (хөтлөгчид баталгаажуулах цонх).
 * Props: title, media (useLocalMedia), call (useCall), host (би хөтлөгч эсэх), onLeave
 *
 * Avatar({ name, big }) - нэрийн эхний үсэгтэй дугуй, өнгө нь нэрээс (шар, ногоон, улаан, ягаан — дизайн шиг ялгаатай)
 * Tile({ name, sub, mic, self }) - оролцогчийн жижиг хэсэг (дуу нь RemoteAudio-гоор тоглоно)
 * Tool({ icon, label, on, danger, onClick, children }) - доод том товч
 * RemoteAudio({ stream, muted }) - оршин суугчийн дууг тоглуулна (дэлгэцэнд харагдахгүй)
 * mmss(s) - секундыг 03:12 хэлбэрт
 */
import { useEffect, useRef, useState } from 'react'
import CallEndOutlined from '@mui/icons-material/CallEndOutlined'
import VolumeUpOutlined from '@mui/icons-material/VolumeUpOutlined'
import VolumeOffOutlined from '@mui/icons-material/VolumeOffOutlined'
import MicOutlined from '@mui/icons-material/MicOutlined'
import MicOffOutlined from '@mui/icons-material/MicOffOutlined'
import VideocamOutlined from '@mui/icons-material/VideocamOutlined'
import VideocamOffOutlined from '@mui/icons-material/VideocamOffOutlined'
import FiberManualRecord from '@mui/icons-material/FiberManualRecord'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import HighQualityOutlined from '@mui/icons-material/HighQualityOutlined'
import useApi from '../../hooks/useApi'
import useMeetingRecorder from '../../hooks/useMeetingRecorder'
import LocalVideo from './LocalVideo'
import RemoteVideo from './RemoteVideo'
import MicLevel from './MicLevel'
import MeetingChat from './MeetingChat'
import './Meeting.css'

const TILES = 7
const QUALITY = { f: 'Авто', h: '360p', q: '180p' }
const NEXT = { f: 'h', h: 'q', q: 'f' }

function Avatar({ name, big }) {
  const text = (name || '?').trim()
  const color = [...text].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4
  return <span className={`call-avatar c${color}${big ? ' big' : ''}`} aria-hidden="true">{text[0]}</span>
}

function Tile({ name, sub, mic, self }) {
  return (
    <div className={self ? 'call-person-tile self' : 'call-person-tile'}>
      <Avatar name={name} />
      <span className="call-person-name">
        {mic ? null : <MicOffOutlined aria-label="Микрофон унтраалттай" />}
        {sub ? `${name} · ${sub}` : name}
      </span>
    </div>
  )
}

function Tool({ icon, label, on, danger, onClick, children }) {
  return (
    <div className="call-tool-wrap">
      <button type="button" className={danger ? 'call-tool danger' : 'call-tool'} aria-pressed={on} onClick={onClick}>
        {icon}
        {label}
      </button>
      {children}
    </div>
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
  const [tab, setTab] = useState('chat')
  const [confirm, setConfirm] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const rec = useMeetingRecorder({ title, media, call })
  const { data } = useApi(host ? null : '/resident/meeting', null, { fallback: null })
  const agenda = data?.meeting?.agenda ?? []
  const others = [...call.people].sort((a, b) => b.host - a.host)
  const chief = others.find((p) => p.host)
  const guests = others.filter((p) => !p.host)
  const tabs = [['chat', 'Чат'], ['people', `Оролцогчид · ${others.length + 1}`], ...(agenda.length ? [['agenda', 'Асуудал']] : [])]

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  function leave() {
    rec.stop()
    onLeave()
  }

  return (
    <div className="call" role="dialog" aria-label={title}>
      <header className="call-top">
        <span className="call-title">
          <b>{title}</b>
          <span className="call-clock"><i className="call-dot" aria-hidden="true" />{rec.recording ? 'Бичиж байна' : 'Шууд'} · {mmss(seconds)}</span>
        </span>
        {agenda.length > 0 && (
          <span className="call-agenda"><b>Асуудал 1/{agenda.length}</b>{agenda[0].title}</span>
        )}
        <span className="call-count"><GroupOutlined aria-hidden="true" />{others.length + 1} оролцогч</span>
      </header>

      <div className="call-body">
        <section className="call-main" aria-label="Хурлын дэлгэц">
          <div className="call-speaker">
            {host && <LocalVideo stream={media.stream} on={!!media.video} />}
            {chief && (
              <RemoteVideo stream={chief.stream} muted={muted} on={chief.cam}>
                <Avatar name={chief.name} big />
              </RemoteVideo>
            )}
            {!host && !chief && <div className="meeting-stage"><p className="meeting-off">Хөтлөгч холбогдож байна…</p></div>}
            <span className="call-speaker-name">
              <span className="call-eq" aria-hidden="true"><i /><i /><i /></span>
              {host ? `${call.me?.name ?? ''} · Хөтлөгч` : chief ? `${chief.name} · СӨХ` : 'Хөтлөгч'}
            </span>
          </div>
          <div className="call-tiles">
            <Tile self name={call.me?.name ?? 'Та'} sub="Та" mic={!!media.audio} />
            {guests.slice(0, TILES).map((p) => <Tile key={p.id} name={p.name} sub={p.unit} mic={p.mic} />)}
            {guests.length > TILES && (
              <div className="call-person-tile more"><b>+{guests.length - TILES}</b><span>оролцогч</span></div>
            )}
          </div>
          {guests.map((p) => <RemoteAudio key={p.id} stream={p.stream} muted={muted} />)}
        </section>

        <aside className="call-panel" aria-label="Хурлын самбар">
          <div className="call-tabs" role="tablist" aria-label="Самбар">
            {tabs.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          {tab === 'chat' && <MeetingChat messages={call.messages} me={call.me} onSend={call.sendChat} />}
          {tab === 'people' && (
            <ul className="call-people">
              <li><Avatar name={call.me?.name} /><span>{call.me?.name} (Та)<small>{host ? 'Хөтлөгч' : call.me?.unit && `${call.me.unit} тоот`}</small></span>{media.audio ? <MicOutlined aria-label="Микрофон асаалттай" /> : <MicOffOutlined aria-label="Микрофон унтраалттай" />}</li>
              {others.map((p) => (
                <li key={p.id}><Avatar name={p.name} /><span>{p.name}<small>{p.host ? 'СӨХ · хөтлөгч' : p.unit && `${p.unit} тоот`}</small></span>{p.mic ? <MicOutlined aria-label="Микрофон асаалттай" /> : <MicOffOutlined aria-label="Микрофон унтраалттай" />}</li>
              ))}
            </ul>
          )}
          {tab === 'agenda' && (
            <ol className="call-agenda-list">
              {agenda.map((a, i) => (
                <li key={a.id}>
                  <span className={i === 0 ? 'call-agenda-n now' : 'call-agenda-n'}>{i + 1}</span>
                  <span><b>{a.title}</b>{a.description && <small>{a.description}</small>}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      <div className="call-bar" role="toolbar" aria-label="Хурлын удирдлага">
        <Tool icon={media.audio ? <MicOutlined /> : <MicOffOutlined />} label={media.audio ? 'Мик асаалттай' : 'Мик унтраалттай'} on={!!media.audio} onClick={() => media.toggle('audio')}>
          {media.audio && <MicLevel track={media.audio} />}
        </Tool>
        {host && <Tool icon={media.video ? <VideocamOutlined /> : <VideocamOffOutlined />} label={media.video ? 'Камер асаалттай' : 'Камер унтраалттай'} on={!!media.video} onClick={() => media.toggle('video')} />}
        {host && (
          <Tool
            icon={<FiberManualRecord className={rec.recording ? 'call-rec-on' : undefined} />}
            label={rec.recording ? `Бичлэг · ${mmss(rec.seconds)}` : 'Бичиж эхлэх'}
            on={rec.recording}
            onClick={rec.recording ? rec.stop : rec.start}
          />
        )}
        {!host && (
          <Tool icon={<HighQualityOutlined />} label={`Чанар · ${QUALITY[call.quality]}`} on={call.quality === 'f'} onClick={() => call.setQuality(NEXT[call.quality])} />
        )}
        <Tool icon={muted ? <VolumeOffOutlined /> : <VolumeUpOutlined />} label={muted ? 'Дуу хаалттай' : 'Дуу нээлттэй'} on={!muted} onClick={() => setMuted(!muted)} />
        <Tool icon={<CallEndOutlined />} label={host ? 'Хурал дуусгах' : 'Хурлаас гарах'} danger onClick={host ? () => setConfirm(true) : leave} />
      </div>
      {rec.error && <p className="meeting-error call-rec-error" role="alert">{rec.error}</p>}

      {confirm && (
        <div className="call-confirm">
          <div role="dialog" aria-modal="true" aria-labelledby="call-end-title">
            <h2 id="call-end-title">Хурлыг бүгдэд дуусгах уу?</h2>
            <p>{others.length} оролцогч хурлаас гарна.{rec.recording ? ' Бичлэг хадгалагдана.' : ''}</p>
            <div>
              <button type="button" onClick={() => setConfirm(false)}>Үргэлжлүүлэх</button>
              <button type="button" className="danger" onClick={leave}>Дуусгах</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
