/**
 * Шууд шинэчлэгдсэн мөрийг гэрэлтүүлнэ.
 * Ашигладаг газрууд:
 * components/admin/Layout
 * components/resident/ResidentLayout
 */

import { useEffect } from 'react'
import { armed } from '../../utils/liveFlash'
import './LiveFlash.css'

function flash(el) {
  if (!el || !el.isConnected || el.closest('[data-no-flash], .live-number')) return
  const { height } = el.getBoundingClientRect()
  if (!height || height > window.innerHeight / 2) return
  el.classList.remove('live-flash')
  void el.offsetWidth
  el.classList.add('live-flash')
  el.addEventListener('animationend', () => el.classList.remove('live-flash'), { once: true })
}

export default function LiveFlash() {
  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      if (!armed()) return
      const changed = new Set()
      for (const m of mutations) {
        if (m.type === 'characterData') changed.add(m.target.parentElement)
        else m.addedNodes.forEach((n) => changed.add(n.nodeType === 1 ? n : n.parentElement))
      }
      changed.forEach(flash)
    })
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    return () => observer.disconnect()
  }, [])

  return null
}
