/**
 * useCall — онлайн хурал Cloudflare SFU-ээр (хүн бүр SFU-тэй ганц RTCPeerConnection) + хурлын чат
 * SFU руу HTTP: /api/sfu/sessions/... (backend proxy, sfuController). Хэн хуралд байгаа, чатыг нийтийн WebSocket-оор (meeting.js).
 * Оршин суугчид зөвхөн дуу (микрофон) илгээнэ, СӨХ-ын дарга (host) дуу + дүрс. Бусад нь профайлаараа харагдана.
 *
 * const call = useCall(media, host)   // media: useLocalMedia-ийн утга
 *   host = true (ажилтан): join({ title, entrance }) → хурал нээнэ (entrance = null бол бүх байр).
 *   host = false (оршин суугч): join() → хуралд орно. Хурал нээгээгүй бол error.
 * Хуралд ормогц SFU session үүсгэж track-уудаа publish хийгээд холбогдсоны дараа { type: 'publish' } илгээнэ.
 * SFU хоосон track-ыг өгдөггүй (empty_track_error), удаан хоосон байсныг устгадаг (not_found_track_error) тул камер/микрофон
 * унтраалттай үед blank() хар дүрс, чимээгүй дуу илгээнэ. publish-ийн tracks = асаалттай нь — бусад нь зөвхөн тэдгээрийг харуулна.
 * Камер/микрофоныг асаах, унтраахад sync() replaceTrack хийж, 1 секундийн дараа publish-ийг дахин илгээнэ.
 * { type: 'tracks', list } ирэх бүрт бусдын шинэ track-ыг pull хийж (алдаа гарвал 2 секундийн дараа, track бүрт 5 хүртэл удаа), show() people-ийг шинэчилнэ.
 * SFU-тэй тохиролцоо (publish, pull) queue-гээр нэг нэгээр явна — зэрэг явбал RTCPeerConnection-ий төлөв эвдэрнэ.
 * live: одоо явагдаж буй хурал { title, entrance } | null — холбогдоход ба хурал эхлэх/дуусахад сервер мэдэгдэнэ.
 * Simulcast: дарга видеог 3 давхаргаар илгээнэ (LAYERS: f 720p, h 360p, q 180p — бүгд 30 fps). Бусад нь pull хийхдээ quality-ээ
 *   preferredRid болгоно; 'asciibetical' тул сүлжээ хүрэлцэхгүй бол SFU доод давхарга руу (f → h → q) өөрөө шилжүүлнэ.
 *   setQuality('f' | 'h' | 'q') — хэрэглэгч өөрөө сонгоно ('f' = Авто), авсан видеог tracks/update-ээр шинэчилнэ.
 * Буцаана: { people ([{ id, name, unit, host, mic, cam, stream }] — өөрөөс бусад), messages, me ({ type, id }), sendChat(body),
 *            live, joined, title, error, join, leave, quality, setQuality }. Хуудаснаас гарахад автоматаар гарна.
 *
 * kindsOf(host) - тухайн хүний илгээх track-ууд: дарга ['audio', 'video'], бусад ['audio']
 * sfu(path, data, method) - backend proxy-гоор Cloudflare SFU API дуудна
 * iceServers() - STUN + TURN (UDP хаалттай сүлжээнд TCP/TLS 443-аар дамжуулна), :53 порттойг хасна (browser удаан гацдаг)
 * connected(pc) - SFU-тэй холбогдож дуустал хүлээнэ (эрт мэдэгдвэл бусад нь track-ыг олохгүй)
 * blank() - хар дүрс, чимээгүй дуу { audio, video, stop }
 * sync(c, tracks) - өөрийн track-уудыг илгээгч transceiver-т тавина (унтраалттай бол blank)
 * announce(c, tracks) - асаалттай track-уудаа { type: 'publish' }-ээр зарлана
 * remote(c, key, mid) - pull/update-ийн track объект (видеод simulcast-ийн сонголт)
 * renegotiate(c, res) - SFU шаардвал offer-ийг хүлээн авч answer илгээнэ
 * publish(c, local) - session үүсгэж өөрийн track-уудыг SFU-д нийтэлнэ (видео — LAYERS)
 * pull(c) - c.list-ээс хараахан аваагүй track-уудыг SFU-ээс авна. Дахин оролдох track байвал true
 * prefer(c) - авсан видеонуудын давхаргыг c.rid болгоно
 */

import { useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { send, subscribe } from '../api/realtime'

const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }]

const LAYERS = [
  { rid: 'f', maxBitrate: 1_500_000, maxFramerate: 30 },
  { rid: 'h', scaleResolutionDownBy: 2, maxBitrate: 400_000, maxFramerate: 30 },
  { rid: 'q', scaleResolutionDownBy: 4, maxBitrate: 120_000, maxFramerate: 30 },
]

const notices = {
  closed: 'Хурал эхлээгүй байна. Ажилтан хурлыг эхлүүлсний дараа нэгдэнэ үү.',
  busy: 'Өөр ажилтан хурал хөтөлж байна.',
  ended: 'Хурал дууслаа.',
  offline: 'Сервертэй холбогдоогүй байна. Түр хүлээгээд дахин оролдоно уу.',
}

function kindsOf(host) {
  return host ? ['audio', 'video'] : ['audio']
}

function sfu(path, data, method = 'post') {
  return api[method]('/sfu/sessions/' + path, data)
}

function remote(c, key, mid) {
  const [sessionId, trackName] = key.split('/')
  const simulcast = { preferredRid: c.rid, priorityOrdering: 'asciibetical', ridNotAvailable: 'asciibetical' }
  return { location: 'remote', sessionId, trackName, mid, ...(trackName === 'video' && { simulcast }) }
}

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

async function iceServers() {
  const { iceServers } = await api.get('/sfu/ice')
  return iceServers.map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53\b/.test(u)) }))
}

async function publish(c, local) {
  c.pc.setConfiguration({ ...c.pc.getConfiguration(), iceServers: await iceServers() })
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
  if (!want.length) return false

  want.forEach((key) => {
    c.pulled[key] = {}
    c.tries[key] = (c.tries[key] ?? 0) + 1
  })
  const res = await sfu(c.session + '/tracks/new', { tracks: want.map((key) => remote(c, key)) })
  res.tracks.forEach((t) => {
    const key = t.sessionId + '/' + t.trackName
    if (t.errorCode) delete c.pulled[key]
    else c.mids[t.mid] = key
  })
  await renegotiate(c, res)
  return res.tracks.some((t) => t.errorCode)
}

async function prefer(c) {
  const tracks = Object.entries(c.mids).filter(([, key]) => key.endsWith('/video')).map(([mid, key]) => remote(c, key, mid))
  if (tracks.length) await renegotiate(c, await sfu(c.session + '/tracks/update', { tracks }, 'put'))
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
  const [quality, setQualityState] = useState('f')
  const rid = useRef('f')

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

  function pullAll(c) {
    return pull(c).then((retry) => retry && setTimeout(() => call.current === c && queue(pullAll), 2000))
  }

  function show(c) {
    const next = {}
    const list = c.list.filter((p) => p.session !== c.session).map((p) => {
      const tracks = p.tracks.map((name) => c.pulled[p.session + '/' + name]?.track).filter(Boolean)
      const old = c.streams[p.id]?.getTracks()
      const same = old && old.length === tracks.length && tracks.every((t) => old.includes(t))
      next[p.id] = same ? c.streams[p.id] : new MediaStream(tracks)
      return { id: p.id, name: p.name, unit: p.unit, host: p.host, mic: p.tracks.includes('audio'), cam: p.tracks.includes('video'), stream: next[p.id] }
    })
    c.streams = next
    setPeople(list)
  }

  function start() {
    stop()
    const c = {
      pc: new RTCPeerConnection({ iceServers: ICE, bundlePolicy: 'max-bundle' }),
      kinds: kindsOf(host), list: [], pulled: {}, tries: {}, mids: {}, streams: {}, blank: blank(), queue: Promise.resolve(), rid: rid.current,
    }
    c.pc.ontrack = (e) => {
      const pulled = c.pulled[c.mids[e.transceiver.mid]]
      if (!pulled) return
      pulled.track = e.track
      show(c)
    }
    call.current = c
    queue((c) => publish(c, local))
  }

  function stop() {
    call.current?.pc.close()
    call.current?.blank.stop()
    call.current = null
    setPeople([])
  }

  function onTracks(list) {
    const c = call.current
    c.list = list
    show(c)
    queue(pullAll)
  }

  useEffect(() => {
    function onMessage(msg) {
      if (msg.type === 'connected') send({ type: 'status' })
      if (msg.type === 'live') setLive(msg.meeting)
      if (msg.type === 'meeting') {
        if (msg.open) {
          setTitle(msg.title)
          return start()
        }
        stop()
        setJoined(false)
        setError(msg.busy ? notices.busy : notices.closed)
      }
      if (msg.type === 'tracks' && call.current) onTracks(msg.list)
      if (msg.type === 'chat-history') {
        setMessages(msg.messages)
        setMe(msg.me)
      }
      if (msg.type === 'chat') setMessages((list) => [...list, msg.message])
      if (msg.type === 'ended') {
        stop()
        setJoined(false)
        setError(notices.ended)
      }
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

  function setQuality(r) {
    rid.current = r
    setQualityState(r)
    if (!call.current) return
    call.current.rid = r
    queue(prefer)
  }

  return { people, messages, me, sendChat, live, joined, title, error, join, leave, quality, setQuality }
}
