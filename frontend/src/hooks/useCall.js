/**
 * Онлайн хурлын холболт: нэгдэх, гарах, хурлын чат (api/realtime-ийн send, subscribe).
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 */

import { useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { send, subscribe } from '../api/realtime'
import { t } from '../i18n'

// online хуралд интернет ээс хамаарч 3 өөр чанартайгаар дүрсийг дамжуулах болно тиймээс дараах нь 
// бидний тэр 3 ялгаатай байдал.
const LAYERS = [
  { rid: 'f', maxBitrate: 1_500_000, maxFramerate: 30 },
  { rid: 'h', scaleResolutionDownBy: 2, maxBitrate: 400_000, maxFramerate: 30 },
  { rid: 'q', scaleResolutionDownBy: 4, maxBitrate: 120_000, maxFramerate: 30 },
]

const notices = {
  closed: t('Хурал эхлээгүй байна. Ажилтан хурлыг эхлүүлсний дараа нэгдэнэ үү.'),
  busy: t('Өөр ажилтан хурал хөтөлж байна.'),
  ended: t('Хурал дууслаа.'),
  offline: t('Сервертэй холбогдоогүй байна. Түр хүлээгээд дахин оролдоно уу.'),
}

function kindsOf(host) {
  return host ? ['audio', 'video'] : ['audio']
}

function sfu(path, data, method = 'post') {
  return api[method]('/sfu/sessions/' + path, data)
}

// цацагдаж буй шууд дамжуулалтыг key ээр нь татах функц
function remote(key) {
  const [sessionId, trackName] = key.split('/')
  const simulcast = { preferredRid: 'f', priorityOrdering: 'asciibetical', ridNotAvailable: 'asciibetical' }
  return { location: 'remote', sessionId, trackName, ...(trackName === 'video' && { simulcast }) }
}

// SFU server тэй холбогдоход тохиролцох гэрээ
async function renegotiate(c, res) {
  if (!res.requiresImmediateRenegotiation) return
  await c.pc.setRemoteDescription(res.sessionDescription)
  await c.pc.setLocalDescription(await c.pc.createAnswer())
  await sfu(c.session + '/renegotiate', { sessionDescription: c.pc.localDescription }, 'put')
}

function connected(pc) {
  return new Promise((ok) => {
    const check = () => pc.connectionState === 'connected' && ok()
    pc.addEventListener('connectionstatechange', check)
    check()
  })
}

function blank() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 120 })
  const paint = setInterval(() => canvas.getContext('2d').fillRect(0, 0, 160, 120), 500)
  const audio = new AudioContext()
  const tracks = {
    audio: audio.createMediaStreamDestination().stream.getAudioTracks()[0],
    video: canvas.captureStream(2).getVideoTracks()[0],
  }
  return { ...tracks, stop: () => { clearInterval(paint); audio.close(); tracks.video.stop() } }
}

function sync(c, tracks) {
  Object.entries(c.senders).forEach(([kind, t]) => t.sender.replaceTrack(tracks[kind] ?? c.blank[kind]))
}

function announce(c, tracks) {
  send({ type: 'publish', session: c.session, tracks: Object.keys(c.senders).filter((kind) => tracks[kind]) })
}

// эгнээ буюу track үүсгээд илгээж байна 
// манай систем дээр бол 3 track үүсгэж байгаа.
async function publish(c, local) {
  const { iceServers } = await api.get('/sfu/ice')
  c.pc.setConfiguration({ ...c.pc.getConfiguration(), iceServers })
  const { sessionId } = await sfu('new')
  c.session = sessionId
  c.senders = Object.fromEntries(c.kinds.map((kind) => [kind, c.pc.addTransceiver(kind, {
    direction: 'sendonly',
    sendEncodings: kind === 'video' ? LAYERS : undefined,
  })]))
  sync(c, local.current)
  await c.pc.setLocalDescription(await c.pc.createOffer())
  const res = await sfu(sessionId + '/tracks/new', {
    sessionDescription: c.pc.localDescription,
    tracks: Object.entries(c.senders).map(([kind, t]) => ({ location: 'local', mid: t.mid, trackName: kind })),
  })
  await c.pc.setRemoteDescription(res.sessionDescription)
  await connected(c.pc)
  await new Promise((ok) => setTimeout(ok, 1000))
  announce(c, local.current)
}

async function pull(c) {
  const want = c.list
    .filter((p) => p.session !== c.session)
    .flatMap((p) => kindsOf(p.host).map((kind) => p.session + '/' + kind))
    .filter((key) => !c.pulled[key] && (c.tries[key] ?? 0) < 5)
  if (!want.length) return

  want.forEach((key) => {
    c.pulled[key] = {}
    c.tries[key] = (c.tries[key] ?? 0) + 1
  })
  const res = await sfu(c.session + '/tracks/new', { tracks: want.map(remote) })
  res.tracks.forEach((t) => {
    const key = t.sessionId + '/' + t.trackName
    if (t.errorCode) delete c.pulled[key]
    else c.mids[t.mid] = key
  })
  await renegotiate(c, res)
  if (res.tracks.some((t) => t.errorCode)) setTimeout(c.retry, 2000)
}

export default function useCall(media, host) {
  const call = useRef(null)
  const local = useRef({})
  const [people, setPeople] = useState([])
  const [messages, setMessages] = useState([])
  const [me, setMe] = useState(null)
  const [joined, setJoined] = useState(false)
  const [title, setTitle] = useState('')
  const [live, setLive] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    local.current = { audio: media.audio, video: media.video }
    const c = call.current
    if (!c?.senders) return
    sync(c, local.current)
    const again = setTimeout(() => announce(c, local.current), 1000)
    return () => clearTimeout(again)
  }, [media.audio, media.video])

  function queue(fn) {
    const c = call.current
    c.queue = c.queue.then(() => call.current === c && fn(c)).catch((err) => setError(err.message))
  }

  function show(c) {
    const next = {}
    const list = c.list.filter((p) => p.session !== c.session).map((p) => {
      const tracks = p.tracks.map((name) => c.pulled[p.session + '/' + name]?.track).filter(Boolean)
      const old = c.streams[p.id]?.getTracks()
      const same = old && old.length === tracks.length && tracks.every((t) => old.includes(t))
      next[p.id] = same ? c.streams[p.id] : new MediaStream(tracks)
      return { ...p, mic: p.tracks.includes('audio'), cam: p.tracks.includes('video'), stream: next[p.id] }
    })
    c.streams = next
    setPeople(list)
  }

  function start() {
    stop()
    const c = {
      pc: new RTCPeerConnection({ bundlePolicy: 'max-bundle' }),
      kinds: kindsOf(host), list: [], pulled: {}, tries: {}, mids: {}, streams: {}, blank: blank(), queue: Promise.resolve(),
      retry: () => call.current === c && queue(pull),
    }
    c.pc.ontrack = (e) => {
      const pulled = c.pulled[c.mids[e.transceiver.mid]]
      if (!pulled) return
      pulled.track = e.track
      show(c)
    }
    call.current = c
    queue(() => publish(c, local))
  }

  function stop() {
    call.current?.pc.close()
    call.current?.blank.stop()
    call.current = null
    setPeople([])
  }

  function close(notice) {
    stop()
    setJoined(false)
    setError(notice)
  }

  useEffect(() => {
    function onMessage(msg) {
      if (msg.type === 'connected') send({ type: 'status' })
      if (msg.type === 'live') setLive(msg.meeting)
      if (msg.type === 'meeting' && !msg.open) close(msg.busy ? notices.busy : notices.closed)
      if (msg.type === 'meeting' && msg.open) {
        setTitle(msg.title)
        start()
      }
      if (msg.type === 'tracks' && call.current) {
        call.current.list = msg.list
        show(call.current)
        queue(pull)
      }
      if (msg.type === 'chat-history') {
        setMessages(msg.messages)
        setMe(msg.me)
      }
      if (msg.type === 'chat') setMessages((list) => [...list, msg.message])
      if (msg.type === 'ended') close(notices.ended)
    }

    const off = subscribe(onMessage)
    send({ type: 'status' })
    return () => {
      send({ type: 'leave' })
      stop()
      off()
    }
  }, [])

  function join(meeting) {
    setError('')
    setMessages([])
    if (!send(host ? { type: 'host', ...meeting } : { type: 'join' })) return setError(notices.offline)
    if (host) {
      setTitle(meeting.title)
      start()
    }
    setJoined(true)
  }

  function leave() {
    send({ type: 'leave' })
    stop()
    setJoined(false)
  }

  function sendChat(body) {
    if (!send({ type: 'chat', body })) throw new Error(notices.offline)
  }

  return { people, messages, me, sendChat, live, joined, title, error, join, leave }
}
