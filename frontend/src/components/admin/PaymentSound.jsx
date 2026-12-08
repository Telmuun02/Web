/**
 * Төлбөр орж ирэх бүрт "дин-дон" дуу — ажилтны Layout-д (супер админд биш).
 * WebSocket-ийн { type: 'change', inserted: ['payments', ...] } мессежээр сонсоно (засвар, устгалд дуугарахгүй).
 * Дууг файлгүйгээр Web Audio-оор үүсгэнэ. 1.5 сек-д нэгээс олон удаа дуугарахгүй (симуляторын ×20 үед чих өвдөхгүй).
 * Хөтөч хэрэглэгч хуудсан дээр нэг ч удаа дараагүй бол дуу гаргахыг зөвшөөрөхгүй — тэр үед чимээгүй өнгөрнө.
 *
 * ding() - (дотоод) хоёр өнгөтэй богино дуу
 */

import { useEffect } from 'react'
import { subscribe } from '../../api/realtime'

const GAP_MS = 1500
let ctx = null
let lastAt = 0

function ding() {
  if (Date.now() - lastAt < GAP_MS) return
  lastAt = Date.now()
  ctx = ctx || new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()

  ;[[880, 0], [1318.5, 0.12]].forEach(([freq, at]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + at
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.5)
  })
}

export default function PaymentSound() {
  useEffect(() => subscribe((msg) => {
    if (msg.type === 'change' && msg.inserted?.includes('payments')) ding()
  }), [])

  return null
}
