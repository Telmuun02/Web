/**
 * Микрофоноос дуу бичнэ (чатботоос дуугаар асуух).
 * Ашигладаг газрууд:
 * components/Chat/ChatWidget
 */

import { useEffect, useRef, useState } from 'react'

const MAX_SECONDS = 15
const RATE = 16000

export async function toWav(blob) {
  const audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer())
  const samples = audio.getChannelData(0).slice(0, MAX_SECONDS * RATE)
  const size = samples.length * 2

  const view = new DataView(new ArrayBuffer(44 + size))
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + size, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, size, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true))

  return new Blob([view], { type: 'audio/wav' })
}

export function useRecorder(onDone) {
  const recorder = useRef(null)
  const [left, setLeft] = useState(0)

  useEffect(() => {
    if (left === 0) return
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : stop()), 1000)
    return () => clearTimeout(timer)
  }, [left])

  useEffect(() => cancel, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const rec = new MediaRecorder(stream)
    rec.ondataavailable = (e) => onDone(e.data)
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      setLeft(0)
    }
    rec.start()
    recorder.current = rec
    setLeft(MAX_SECONDS)
  }

  function stop() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  function cancel() {
    if (recorder.current) recorder.current.ondataavailable = null
    stop()
  }

  return { recording: left > 0, left, start, stop, cancel }
}
