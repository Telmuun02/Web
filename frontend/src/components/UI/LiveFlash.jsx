/**
 * Realtime-оор өөрчлөгдсөн хэсгийг гэрэлтүүлнэ — хуудас бүрд тусад нь код бичихгүй.
 * Layout (ажилтан) ба ResidentLayout-д нэг удаа: <LiveFlash />
 * useApi-ийн live (WebSocket) дахин татсан өгөгдөл ирэхэд armFlash() (utils/liveFlash) дуудагдана; дараагийн ~0.8 сек
 * DOM-д өөрчлөгдсөн текст, шинээр нэмэгдсэн мөр бүрийг шар хүрээгээр 1.6 сек гэрэлтүүлнэ.
 * Гэрэлтүүлэхгүй: data-no-flash доторх (цаг, "… сек өмнө"), LiveNumber (өөрөө хөдөлдөг), дэлгэцийн талаас өндөр хэсэг
 *
 * flash(el) - (дотоод) нэг элементийг гэрэлтүүлнэ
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
