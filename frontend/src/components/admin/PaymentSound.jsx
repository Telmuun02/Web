/**
 * Төлбөр орж ирэхэд дуу гаргана (api/realtime).
 * Ашигладаг газрууд:
 * components/admin/Layout
 */

import { useEffect } from 'react'
import { subscribe } from '../../api/realtime'
import { ding } from '../../utils/sound'

const GAP_MS = 1500
let lastAt = 0

export default function PaymentSound() {
  useEffect(() => subscribe((msg) => {
    if (msg.type !== 'change' || !msg.inserted?.includes('payments') || Date.now() - lastAt < GAP_MS) return
    lastAt = Date.now()
    ding()
  }), [])

  return null
}
