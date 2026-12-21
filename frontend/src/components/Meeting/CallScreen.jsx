/**
 * Хурал явагдаж байх үеийн дэлгэц.
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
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
import useMeetingRecorder from '../../hooks/useMeetingRecorder'
import LocalVideo from './LocalVideo'
import RemoteVideo from './RemoteVideo'
import MicLevel from './MicLevel'
import MeetingChat from './MeetingChat'
import { t } from '../../i18n'
import './Meeting.css'

const TILES = 7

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
        {mic ? null : <MicOffOutlined aria-label={t('Микрофон унтраалттай')} />}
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
  const others = [...call.people].sort((a, b) => b.host - a.host)
  const chief = others.find((p) => p.host)
  const guests = others.filter((p) => !p.host)
  const tabs = [['chat', t('Чат')], ['people', t('Оролцогчид · {0}', others.length + 1)]]

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  async function leave() {
    setConfirm(false)
    if ((await rec.stop()) === false) return
    onLeave()
  }

  return (
    <div className="call" role="dialog" aria-label={title}>
      <header className="call-top">
        <span className="call-title">
          <b>{title}</b>
          <span className="call-clock"><i className="call-dot" aria-hidden="true" />{rec.recording ? t('Бичиж байна') : rec.saving ? t('Бичлэг хадгалж байна…') : t('Шууд')} · {mmss(seconds)}</span>
        </span>
        <span className="call-count"><GroupOutlined aria-hidden="true" />{t('{0} оролцогч', others.length + 1)}</span>
      </header>

      <div className="call-body">
        <section className="call-main" aria-label={t('Хурлын дэлгэц')}>
          <div className="call-speaker">
            {host && <LocalVideo stream={media.stream} on={!!media.video} />}
            {chief && (
              <RemoteVideo stream={chief.stream} muted={muted} on={chief.cam}>
                <Avatar name={chief.name} big />
              </RemoteVideo>
            )}
            {!host && !chief && <div className="meeting-stage"><p className="meeting-off">{t('Хөтлөгч холбогдож байна…')}</p></div>}
            <span className="call-speaker-name">
              <span className="call-eq" aria-hidden="true"><i /><i /><i /></span>
              {host ? t('{0} · Хөтлөгч', call.me?.name ?? '') : chief ? t('{0} · СӨХ', chief.name) : t('Хөтлөгч')}
            </span>
          </div>
          <div className="call-tiles">
            <Tile self name={call.me?.name ?? t('Та')} sub={t('Та')} mic={!!media.audio} />
            {guests.slice(0, TILES).map((p) => <Tile key={p.id} name={p.name} sub={p.unit} mic={p.mic} />)}
            {guests.length > TILES && (
              <div className="call-person-tile more"><b>+{guests.length - TILES}</b><span>{t('оролцогч')}</span></div>
            )}
          </div>
          {guests.map((p) => <RemoteAudio key={p.id} stream={p.stream} muted={muted} />)}
        </section>

        <aside className="call-panel" aria-label={t('Хурлын самбар')}>
          <div className="call-tabs" role="tablist" aria-label={t('Самбар')}>
            {tabs.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          {tab === 'chat' && <MeetingChat messages={call.messages} me={call.me} onSend={call.sendChat} />}
          {tab === 'people' && (
            <ul className="call-people">
              <li><Avatar name={call.me?.name} /><span>{t('{0} (Та)', call.me?.name)}<small>{host ? t('Хөтлөгч') : call.me?.unit && t('{0} тоот', call.me.unit)}</small></span>{media.audio ? <MicOutlined aria-label={t('Микрофон асаалттай')} /> : <MicOffOutlined aria-label={t('Микрофон унтраалттай')} />}</li>
              {others.map((p) => (
                <li key={p.id}><Avatar name={p.name} /><span>{p.name}<small>{p.host ? t('СӨХ · хөтлөгч') : p.unit && t('{0} тоот', p.unit)}</small></span>{p.mic ? <MicOutlined aria-label={t('Микрофон асаалттай')} /> : <MicOffOutlined aria-label={t('Микрофон унтраалттай')} />}</li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <div className="call-bar" role="toolbar" aria-label={t('Хурлын удирдлага')}>
        <Tool icon={media.audio ? <MicOutlined /> : <MicOffOutlined />} label={media.audio ? t('Мик асаалттай') : t('Мик унтраалттай')} on={!!media.audio} onClick={() => media.toggle('audio')}>
          {media.audio && <MicLevel track={media.audio} />}
        </Tool>
        {host && <Tool icon={media.video ? <VideocamOutlined /> : <VideocamOffOutlined />} label={media.video ? t('Камер асаалттай') : t('Камер унтраалттай')} on={!!media.video} onClick={() => media.toggle('video')} />}
        {host && !rec.saving && (
          <Tool
            icon={<FiberManualRecord className={rec.recording ? 'call-rec-on' : undefined} />}
            label={rec.recording ? t('Бичлэг · {0}', mmss(rec.seconds)) : t('Бичиж эхлэх')}
            on={rec.recording}
            onClick={rec.recording ? rec.stop : rec.start}
          />
        )}
        <Tool icon={muted ? <VolumeOffOutlined /> : <VolumeUpOutlined />} label={muted ? t('Дуу хаалттай') : t('Дуу нээлттэй')} on={!muted} onClick={() => setMuted(!muted)} />
        <Tool icon={<CallEndOutlined />} label={host ? t('Хурал дуусгах') : t('Хурлаас гарах')} danger onClick={host ? () => setConfirm(true) : leave} />
      </div>
      {rec.saving && <p className="call-saving" role="status">{t('Бичлэг хадгалж байна… Цонхоо хаахгүй байна уу')}</p>}
      {rec.error && <p className="meeting-error call-rec-error" role="alert">{rec.error}</p>}

      {confirm && (
        <div className="call-confirm">
          <div role="dialog" aria-modal="true" aria-labelledby="call-end-title">
            <h2 id="call-end-title">{t('Хурлыг бүгдэд дуусгах уу?')}</h2>
            <p>{t('{0} оролцогч хурлаас гарна.{1}', others.length, rec.recording ? ` ${t('Бичлэг хадгалагдана.')}` : '')}</p>
            <div>
              <button type="button" onClick={() => setConfirm(false)}>{t('Үргэлжлүүлэх')}</button>
              <button type="button" className="danger" onClick={leave}>{t('Дуусгах')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
