/**
 * useMeetingRecorder({ title, media, call }) — хурлыг бичнэ (зөвхөн хөтлөгч — СӨХ-ын дарга).
 * Нэг canvas-д голд даргын дүрс, зүүн талд оролцогчид, баруун талд хурлын чат зурж, бүх хүний дууг AudioContext-оор холиод
 * MediaRecorder (webm) → 5MB тутамд хэсгээр /api/admin/recordings руу (R2 multipart — сүүлчийнхээс бусад хэсэг ≥ 5MB байх ёстой).
 * Бичиж эхэлсний дараа асаасан камер, микрофон, орж ирсэн (эсвэл микрофоноо асаасан) оролцогчийн дуу ч бичлэгт орно.
 * Камергүй үед голд нь даргын нэрийн үсэгтэй дугуй, "Камер асаагүй байна" гэж зурна.
 * Холигчид үргэлж чимээгүй ConstantSource холбоно: эх үүсвэргүй (микрофон унтраалттай, хэн ч дуугараагүй) дууны урсгал
 * дээж гаргадаггүй тул MediaRecorder түүнийг хүлээгээд нэг ч байт бичдэггүй байсан (0 байт файл).
 * Гүйлгэх: MediaRecorder-ын webm-д нийт урт (Duration) байдаггүй тул тоглуулагч гүйлгэж чаддаггүй.
 *   Эхний ≥ 5MB (толгой нь тэнд) санах ойд барина → бусад хэсэг 2, 3, ... дугаартай шууд явна → зогсоход
 *   fixWebmDuration толгойд уртыг бичиж, 1-р хэсэг болгон хамгийн сүүлд илгээнэ (R2 хэсгийг дугаараар нь нийлүүлдэг).
 * Буцаана: { recording, seconds, error, start(), stop() }
 *
 * draw(ctx, video, s) - нэг кадр (1280×720); s — { people, messages, cam, name }
 * plug(c, id, stream) - нэг дууны урсгалыг холигчид холбоно; урсгал солигдвол хуучныг салгана, дуугүй бол юу ч холбохгүй
 */

import { useEffect, useRef, useState } from 'react'
import fixWebmDuration from 'fix-webm-duration'
import api from '../api/client'

const W = 1280
const H = 720
const PART = 5 * 1024 * 1024
const BG = '#0f0c26'
const TEXT = '#ffffff'
const ACCENT = '#ffc24b'
const TILE = '#1a1547'
const BUTTON = '#2c2560'
const MUTED = '#a8a4c8'

function plug(c, id, stream) {
  const old = c.sources[id]
  const has = stream?.getAudioTracks().length > 0
  if (old && old.stream === stream && has) return
  old?.node.disconnect()
  delete c.sources[id]
  if (!has) return
  const node = c.audio.createMediaStreamSource(stream)
  node.connect(c.mix)
  c.sources[id] = { stream, node }
}

function draw(ctx, video, { people, messages, cam, name }) {
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
  if (cam && video.readyState >= 2 && video.videoWidth > 0) {
    ctx.drawImage(video, 240, 60, 700, 525)
  } else {
    ctx.fillStyle = TILE
    ctx.fillRect(240, 60, 700, 525)
    ctx.fillStyle = BUTTON
    ctx.beginPath()
    ctx.arc(590, 290, 70, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = TEXT
    ctx.textAlign = 'center'
    ctx.font = 'bold 64px sans-serif'
    ctx.fillText((name || '?').trim()[0], 590, 313)
    ctx.font = '20px sans-serif'
    ctx.fillText(name || '', 590, 410)
    ctx.fillStyle = MUTED
    ctx.font = '16px sans-serif'
    ctx.fillText('Камер асаагүй байна', 590, 440)
    ctx.textAlign = 'left'
  }

  ctx.fillStyle = TEXT
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText(`Оролцогчид (${people.length})`, 20, 40)
  ctx.font = '16px sans-serif'
  people.slice(0, 24).forEach((p, i) => ctx.fillText(`${p.mic ? '●' : '○'} ${p.name}`, 20, 75 + i * 26))

  ctx.font = 'bold 18px sans-serif'
  ctx.fillText('Шууд чат', 960, 40)
  ctx.font = '15px sans-serif'
  messages.slice(-10).forEach((m, i) => {
    ctx.fillStyle = ACCENT
    ctx.fillText(m.sender?.name ?? '', 960, 80 + i * 58)
    ctx.fillStyle = TEXT
    ctx.fillText((m.body ?? '').slice(0, 34), 960, 100 + i * 58)
  })
}

export default function useMeetingRecorder({ title, media, call }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const live = useRef({ people: [], messages: [] })
  const r = useRef(null)

  useEffect(() => {
    live.current = {
      people: [{ name: call.me?.name ?? 'Би', mic: !!media.audio }, ...call.people],
      messages: call.messages,
      cam: !!media.video,
      name: call.me?.name ?? '',
    }
  })

  useEffect(() => {
    const c = r.current
    if (!c) return
    call.people.forEach((p) => plug(c, p.id, p.stream))
  }, [call.people, recording])

  useEffect(() => {
    const c = r.current
    if (!c) return
    c.video.srcObject = media.video ? new MediaStream([media.video]) : null
    if (media.video) c.video.play().catch(() => {})
    plug(c, 'me', media.audio ? new MediaStream([media.audio]) : null)
  }, [media.video, media.audio, recording])

  async function start() {
    setError('')
    try {
      const { id } = await api.post('/admin/recordings', { title })
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
      const ctx = canvas.getContext('2d')
      const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true })
      const audio = new AudioContext()
      await audio.resume()
      const mix = audio.createMediaStreamDestination()
      const hum = audio.createConstantSource()
      hum.offset.value = 0
      hum.connect(mix)
      hum.start()

      const stream = new MediaStream([...canvas.captureStream(25).getVideoTracks(), ...mix.stream.getAudioTracks()])
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 1500000 })
      const c = { id, rec, audio, mix, video, sources: {}, chunks: [], size: 0, first: null, next: 2, parts: [], queue: Promise.resolve(), began: Date.now() }
      r.current = c

      const put = async (n, blob) => {
        c.parts.push(await api.put(`/admin/recordings/${id}/parts/${n}`, blob, { headers: { 'Content-Type': 'application/octet-stream' } }))
      }
      const take = () => {
        const blob = new Blob(c.chunks, { type: 'video/webm' })
        c.chunks = []
        c.size = 0
        return blob
      }
      const upload = (blob) => {
        const n = c.next++
        c.queue = c.queue.then(() => put(n, blob))
      }

      rec.ondataavailable = (e) => {
        if (!e.data.size) return
        c.chunks.push(e.data)
        c.size += e.data.size
        if (c.size < PART) return
        if (c.first) upload(take())
        else c.first = take()
      }
      rec.onstop = () => {
        const ms = Date.now() - c.began
        if (!c.first) c.first = take()
        else if (c.size > 0) upload(take())
        c.queue = c.queue
          .then(async () => put(1, await fixWebmDuration(c.first, ms, { logger: false })))
          .then(() => api.post(`/admin/recordings/${id}/finish`, { parts: c.parts, duration: Math.round(ms / 1000) }))
          .catch((err) => setError(err.message))
      }

      c.paint = setInterval(() => draw(ctx, video, live.current), 40)
      c.tick = setInterval(() => setSeconds(Math.round((Date.now() - c.began) / 1000)), 1000)
      rec.start(2000)
      setSeconds(0)
      setRecording(true)
    } catch (err) {
      setError(err.message)
    }
  }

  function stop() {
    const c = r.current
    if (!c) return
    clearInterval(c.paint)
    clearInterval(c.tick)
    c.rec.stop()
    c.audio.close()
    r.current = null
    setRecording(false)
  }

  useEffect(() => () => stop(), [])

  return { recording, seconds, error, start, stop }
}
