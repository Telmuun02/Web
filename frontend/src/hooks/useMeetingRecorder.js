/**
 * useMeetingRecorder({ title, media, call }) — хурлыг бичнэ (зөвхөн хөтлөгч — СӨХ-ын дарга).
 * Нэг canvas-д голд даргын дүрс, зүүн талд оролцогчид, баруун талд хурлын чат зурж, бүх хүний дууг AudioContext-оор холиод
 * MediaRecorder (webm) → яг 5MB хэсгээр /api/admin/recordings руу (R2 multipart — сүүлчийнхээс бусад хэсэг бүр ИЖИЛ хэмжээтэй, ≥ 5MB байх ёстой).
 *   Хэсэг илгээж чадахгүй бол 3 удаа оролдоно.
 * Бичиж эхэлсний дараа асаасан камер, микрофон, орж ирсэн (эсвэл микрофоноо асаасан) оролцогчийн дуу ч бичлэгт орно.
 * Камергүй үед голд нь даргын нэрийн үсэгтэй дугуй, "Камер асаагүй байна" гэж зурна.
 * Холигчид үргэлж чимээгүй ConstantSource холбоно: эх үүсвэргүй (микрофон унтраалттай, хэн ч дуугараагүй) дууны урсгал
 * дээж гаргадаггүй тул MediaRecorder түүнийг хүлээгээд нэг ч байт бичдэггүй байсан (0 байт файл).
 * Гүйлгэх: webm толгойд нийт уртыг нь нэмнэ (utils/webm). 1-р хэсгийг (толгой нь тэнд) санах ойд барьж, зогсоход уртыг бичээд хамгийн сүүлд илгээнэ.
 * Буцаана: { recording, saving, seconds, error, start(), stop() }
 *   stop() → Promise: true — хадгалагдсан, false — алдаа (error-д). Бичээгүй бол undefined. Бичиж/хадгалж байхад таб хаахад browser асууна
 *
 * draw(ctx, video, s) - нэг кадр (1280×720); s — { people, messages, cam, name }
 * plug(c, id, stream) - нэг дууны урсгалыг холигчид холбоно; урсгал солигдвол хуучныг салгана, дуугүй бол юу ч холбохгүй
 */

import { useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { fill, reserve } from '../utils/webm'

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
  const [saving, setSaving] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const live = useRef({ people: [], messages: [] })
  const r = useRef(null)
  const done = useRef(undefined)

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
      const c = { id, rec, audio, mix, video, sources: {}, at: -1, buf: new Blob(), first: null, next: 1, parts: [], queue: Promise.resolve(), began: Date.now() }
      r.current = c

      const put = async (n, blob) => {
        for (let i = 1; ; i++) {
          try {
            c.parts.push(await api.put(`/admin/recordings/${id}/parts/${n}`, blob, { headers: { 'Content-Type': 'application/octet-stream' } }))
            return
          } catch (err) {
            if (i === 3) throw err
          }
        }
      }
      const flush = async (min) => {
        while (c.buf.size >= min) {
          const blob = c.buf.slice(0, PART)
          c.buf = c.buf.slice(PART)
          if (c.next === 1) c.first = blob
          else await put(c.next, blob)
          c.next++
        }
      }
      const add = async (data) => {
        if (c.at < 0) {
          const head = reserve(new Uint8Array(await data.arrayBuffer()))
          c.at = head.at
          c.buf = new Blob([head.bytes])
        } else c.buf = new Blob([c.buf, data])
        await flush(PART)
      }

      rec.ondataavailable = (e) => {
        if (e.data.size) c.queue = c.queue.then(() => add(e.data))
      }
      c.done = new Promise((resolve) => {
        rec.onstop = () => {
          const ms = Date.now() - c.began
          c.queue
            .then(() => flush(1))
            .then(() => {
              if (!c.first) throw new Error('видео бичигдээгүй')
              return put(1, fill(c.first, c.at, ms))
            })
            .then(() => api.post(`/admin/recordings/${id}/finish`, { parts: c.parts, duration: Math.round(ms / 1000) }))
            .then(() => resolve(true))
            .catch((err) => {
              setError(`Бичлэг хадгалагдсангүй: ${err.message}`)
              done.current = undefined
              resolve(false)
            })
            .finally(() => setSaving(false))
        }
      })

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
    if (!c) return done.current
    clearInterval(c.paint)
    clearInterval(c.tick)
    c.rec.stop()
    c.audio.close()
    r.current = null
    setRecording(false)
    setSaving(true)
    done.current = c.done
    return c.done
  }

  useEffect(() => () => { stop() }, [])

  useEffect(() => {
    if (!recording && !saving) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [recording, saving])

  return { recording, saving, seconds, error, start, stop }
}
