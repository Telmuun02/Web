/**
 * useCall(host) — онлайн хурал Cloudflare SFU-ээр (вэбийн hooks/useCall.js-ийн утасны хувилбар, react-native-webrtc)
 * Хүн бүр SFU-тэй ганц RTCPeerConnection; SFU руу HTTP: /api/sfu/sessions/... (backend proxy). Хэн хуралд байгаа, чатыг WebSocket-оор.
 * Оршин суугч зөвхөн дуу, ажилтан (host) дуу + дүрс илгээнэ.
 * Вэбээс ялгаа: хоосон track-ын оронд (canvas, AudioContext утсанд алга) жинхэнэ track-ыг enabled=false болгоно — SFU чимээгүй дуу,
 *   хар дүрс авна, track нь устахгүй.
 *
 * const call = useCall(host)
 *   join(meeting?) — host: { title, entrance } (хурал нээнэ), оршин суугч: хуралд орно. Анх микрофон (host-д камер) зөвшөөрөл асууна
 *   leave(), toggle('audio' | 'video'), sendChat(body)
 *   setQuality('f' | 'h' | 'q') — авах видеоны чанар ('f' = Авто), авсан видеог tracks/update-ээр шинэчилнэ (вэбтэй ижил)
 *   → { people ([{ id, name, unit, host, mic, cam, stream }] — өөрөөс бусад), self ({ stream, audio, video }), mic, cam,
 *       messages, me, live, joined, title, error, quality }
 *
 * kindsOf(host) - илгээх track-ууд; sfu(path, data, method) - SFU proxy; connected(pc) - холбогдтол хүлээнэ
 * iceServers() - STUN + TURN (UDP хаалттай сүлжээнд TCP/TLS 443-аар), :53 порттойг хасна
 * announce(c, on) - асаалттай track-уудаа { type: 'publish' }-ээр зарлана; publish(c, media, on) - session үүсгэж track-уудаа нийтэлнэ
 * remote(c, key, mid) - SFU-ээс авах track; видео бол c.rid давхаргаас эхэлнэ
 * renegotiate(c, res) - SFU шаардвал SDP-г дахин тохируулна
 * pull(c) - бусдын хараахан аваагүй track-уудыг SFU-ээс авна, дахин оролдох track байвал true
 * prefer(c) - авсан видеонуудын давхаргыг c.rid болгоно
 * Simulcast: host видеог 3 давхаргаар (LAYERS: 720/360/180p, 30 fps) илгээнэ; pull — сонгосон давхаргаас эхэлж сүлжээ муудвал SFU доош шилжүүлнэ.
 */
import { useEffect, useRef, useState } from 'react'
import { MediaStream, RTCPeerConnection, mediaDevices } from 'react-native-webrtc'
import api from './api'
import { send, subscribe } from './realtime'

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
  denied: 'Микрофон (камер) ашиглах зөвшөөрөл өгнө үү.',
}

const kindsOf = (host) => (host ? ['audio', 'video'] : ['audio'])
const sfu = (path, data, method = 'post') => api[method]('/sfu/sessions/' + path, data)

function connected(pc) {
  return new Promise((ok) => {
    const check = () => pc.connectionState === 'connected' && ok()
    pc.addEventListener('connectionstatechange', check)
    check()
  })
}

function announce(c, on) {
  send({ type: 'publish', session: c.session, tracks: c.kinds.filter((kind) => on[kind]) })
}

async function iceServers() {
  const { iceServers } = await api.get('/sfu/ice')
  return iceServers.map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53\b/.test(u)) }))
}

async function publish(c, media, on) {
  c.pc.setConfiguration({ ...c.pc.getConfiguration(), iceServers: await iceServers() })
  const { sessionId } = await sfu('new')
  c.session = sessionId
  const senders = c.kinds.map((kind) => [kind, c.pc.addTransceiver(media[kind], {
    direction: 'sendonly',
    streams: [media.stream],
    sendEncodings: kind === 'video' ? LAYERS : undefined,
  })])
  await c.pc.setLocalDescription(await c.pc.createOffer())
  const res = await sfu(sessionId + '/tracks/new', {
    sessionDescription: c.pc.localDescription,
    tracks: senders.map(([kind, t]) => ({ location: 'local', mid: t.mid, trackName: kind })),
  })
  await c.pc.setRemoteDescription(res.sessionDescription)
  await connected(c.pc)
  await new Promise((ok) => setTimeout(ok, 1000))
  c.published = true
  announce(c, on.current)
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

export default function useCall(host) {
  const call = useRef(null)
  const media = useRef(null)
  const on = useRef({ audio: false, video: host })
  const [flags, setFlags] = useState(on.current)
  const [self, setSelf] = useState(null)
  const [people, setPeople] = useState([])
  const [messages, setMessages] = useState([])
  const [me, setMe] = useState(null)
  const [joined, setJoined] = useState(false)
  const [title, setTitle] = useState('')
  const [live, setLive] = useState(null)
  const [error, setError] = useState('')
  const [quality, setQualityState] = useState('f')
  const rid = useRef('f')

  function apply() {
    const m = media.current
    if (!m) return
    if (m.audio) m.audio.enabled = on.current.audio
    if (m.video) m.video.enabled = on.current.video
    setFlags({ ...on.current })
    const c = call.current
    if (c?.published) announce(c, on.current)
  }

  function toggle(kind) {
    on.current = { ...on.current, [kind]: !on.current[kind] }
    apply()
  }

  async function getMedia() {
    if (media.current) return media.current
    const stream = await mediaDevices.getUserMedia({ audio: true, video: host ? { facingMode: 'user', width: 1280, height: 720, frameRate: 30 } : false })
    media.current = { stream, audio: stream.getAudioTracks()[0], video: stream.getVideoTracks()[0] }
    setSelf(media.current)
    apply()
    return media.current
  }

  function queue(fn) {
    const c = call.current
    c.queue = c.queue.then(() => call.current === c && fn(c)).catch((err) => setError(err.message))
  }

  function pullAll(c) {
    return pull(c).then((retry) => retry && setTimeout(() => call.current === c && queue(pullAll), 2000))
  }

  function show(c) {
    const next = {}
    setPeople(
      c.list.filter((p) => p.session !== c.session).map((p) => {
        const tracks = p.tracks.map((name) => c.pulled[p.session + '/' + name]?.track).filter(Boolean)
        const old = c.streams[p.id]?.getTracks()
        const same = old && old.length === tracks.length && tracks.every((t) => old.includes(t))
        next[p.id] = same ? c.streams[p.id] : new MediaStream(tracks)
        return { id: p.id, name: p.name, unit: p.unit, host: p.host, mic: p.tracks.includes('audio'), cam: p.tracks.includes('video'), stream: next[p.id] }
      }),
    )
    c.streams = next
  }

  function start() {
    stop()
    const c = { pc: new RTCPeerConnection({ iceServers: ICE, bundlePolicy: 'max-bundle' }), kinds: kindsOf(host), list: [], pulled: {}, tries: {}, mids: {}, streams: {}, queue: Promise.resolve(), rid: rid.current }
    c.pc.addEventListener('track', (e) => {
      const pulled = c.pulled[c.mids[e.transceiver.mid]]
      if (!pulled) return
      pulled.track = e.track
      show(c)
    })
    call.current = c
    queue((c) => publish(c, media.current, on))
  }

  function stop() {
    call.current?.pc.close()
    call.current = null
    setPeople([])
  }

  function release() {
    media.current?.stream.getTracks().forEach((t) => t.stop())
    media.current = null
    setSelf(null)
  }

  useEffect(() => {
    const off = subscribe((msg) => {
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
      if (msg.type === 'tracks' && call.current) {
        call.current.list = msg.list
        show(call.current)
        queue(pullAll)
      }
      if (msg.type === 'chat-history') {
        setMessages(msg.messages)
        setMe(msg.me)
      }
      if (msg.type === 'chat') setMessages((list) => [...list, msg.message])
      if (msg.type === 'ended') {
        stop()
        release()
        setJoined(false)
        setError(notices.ended)
      }
    })
    send({ type: 'status' })
    return () => {
      send({ type: 'leave' })
      stop()
      release()
      off()
    }
  }, [])

  async function join(meeting) {
    setError('')
    setMessages([])
    try {
      await getMedia()
    } catch {
      return setError(notices.denied)
    }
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
    release()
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

  return { people, self, mic: flags.audio, cam: flags.video, messages, me, live, joined, title, error, quality, join, leave, toggle, sendChat, setQuality }
}
