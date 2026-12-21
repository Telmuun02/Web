/**
 * Хурлыг бичиж, хэсэг хэсгээр нь сервер рүү илгээнэ.
 * Ашигладаг газрууд:
 * components/Meeting/CallScreen
 */

import { useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { fill, reserve } from '../utils/webm'
import { t } from '../i18n'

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
  if (has && old?.stream === stream) return
  old?.node.disconnect()
  delete c.sources[id]
  if (!has) return
  const node = c.audio.createMediaStreamSource(stream)
  node.connect(c.mix)
  c.sources[id] = { stream, node }
}

function write(ctx, text, x, y, font, color = TEXT) {
  ctx.font = `${font} sans-serif`
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

function draw(ctx, video, { people, messages, cam, name }) {
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
  if (cam && video.readyState >= 2) {
    ctx.drawImage(video, 240, 60, 700, 525)
  } else {
    ctx.fillStyle = TILE
    ctx.fillRect(240, 60, 700, 525)
    ctx.fillStyle = BUTTON
    ctx.beginPath()
    ctx.arc(590, 290, 70, 0, Math.PI * 2)
    ctx.fill()
    ctx.textAlign = 'center'
    write(ctx, name.trim()[0], 590, 313, 'bold 64px')
    write(ctx, name, 590, 410, '20px')
    write(ctx, t('Камер асаагүй байна'), 590, 440, '16px', MUTED)
    ctx.textAlign = 'left'
  }

  write(ctx, t('Оролцогчид ({0})', people.length), 20, 40, 'bold 18px')
  people.slice(0, 24).forEach((p, i) => write(ctx, `${p.mic ? '●' : '○'} ${p.name}`, 20, 75 + i * 26, '16px'))

  write(ctx, t('Шууд чат'), 960, 40, 'bold 18px')
  messages.slice(-10).forEach((m, i) => {
    write(ctx, m.sender?.name ?? '', 960, 80 + i * 58, '15px', ACCENT)
    write(ctx, (m.body ?? '').slice(0, 34), 960, 100 + i * 58, '15px')
  })
}

export default function useMeetingRecorder({ title, media, call }) {
  const [recording, setRecording] = useState(false)
  const [saving, setSaving] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const live = useRef(null)
  const session = useRef(null)
  const done = useRef(undefined)

  useEffect(() => {
    const name = call.me?.name || t('Би')
    live.current = {
      name,
      people: [{ name, mic: !!media.audio }, ...call.people],
      messages: call.messages,
      cam: !!media.video,
    }
  })

  useEffect(() => {
    const c = session.current
    if (c) call.people.forEach((p) => plug(c, p.id, p.stream))
  }, [call.people, recording])

  useEffect(() => {
    const c = session.current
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
      const began = Date.now()
      const parts = []
      let queue = Promise.resolve()
      let buffer, first, lengthAt

      async function put(n, blob, tries = 3) {
        try {
          parts.push(await api.put(`/admin/recordings/${id}/parts/${n}`, blob, { headers: { 'Content-Type': 'application/octet-stream' } }))
        } catch (err) {
          if (tries === 1) throw err
          await put(n, blob, tries - 1)
        }
      }

      async function flush(min) {
        while (buffer?.size >= min) {
          const blob = buffer.slice(0, PART)
          buffer = buffer.slice(PART)
          if (first) await put(parts.length + 2, blob)
          else first = blob
        }
      }

      async function add(data) {
        if (buffer) {
          buffer = new Blob([buffer, data])
        } else {
          const head = reserve(new Uint8Array(await data.arrayBuffer()))
          lengthAt = head.at
          buffer = new Blob([head.bytes])
        }
        await flush(PART)
      }

      async function save() {
        const ms = Date.now() - began
        try {
          await queue
          await flush(1)
          if (!first) throw new Error(t('видео бичигдээгүй'))
          await put(1, fill(first, lengthAt, ms))
          await api.post(`/admin/recordings/${id}/finish`, { parts, duration: Math.round(ms / 1000) })
          return true
        } catch (err) {
          setError(t('Бичлэг хадгалагдсангүй: {0}', err.message))
          done.current = undefined
          return false
        } finally {
          setSaving(false)
        }
      }

      rec.ondataavailable = (e) => {
        if (e.data.size) queue = queue.then(() => add(e.data))
      }
      session.current = {
        rec, audio, mix, video, sources: {},
        saved: new Promise((stopped) => { rec.onstop = stopped }).then(save),
        paint: setInterval(() => draw(ctx, video, live.current), 40),
        tick: setInterval(() => setSeconds(Math.round((Date.now() - began) / 1000)), 1000),
      }
      rec.start(2000)
      setSeconds(0)
      setRecording(true)
    } catch (err) {
      setError(err.message)
    }
  }

  function stop() {
    const c = session.current
    if (!c) return done.current
    clearInterval(c.paint)
    clearInterval(c.tick)
    c.rec.stop()
    c.audio.close()
    session.current = null
    setRecording(false)
    setSaving(true)
    done.current = c.saved
    return c.saved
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
