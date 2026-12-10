/**
 * Өгсөн хүснэгтүүдийн аль нэг өөрчлөгдөхөд onChange-ийг дуудна (300мс-д нэг удаа).
 * WebSocket тасраад дахин холбогдоход ч дуудна — тасарсан хооронд алдагдсан өөрчлөлтийг нөхнө.
 * Tab далд (document.hidden) байхад дуудахгүй — tab руу буцаж ороход нэг л удаа дуудна (далд tab-ууд API-г дэмий ачаалахгүй).
 *   useTableChange(['requests'], reload)
 * tables хоосон / null бол юу ч хийхгүй (холболт ч нээхгүй).
 */

import { useEffect, useRef } from 'react'
import { subscribe } from '../api/realtime'

export function useTableChange(tables, onChange) {
  const ref = useRef(onChange)
  useEffect(() => {
    ref.current = onChange
  })
  const key = (tables || []).join(',')

  useEffect(() => {
    if (!key) return
    const watched = key.split(',')
    let timer = null
    let pending = false

    const fire = () => {
      if (document.hidden) {
        pending = true
        return
      }
      pending = false
      ref.current()
    }
    const onVisible = () => !document.hidden && pending && fire()

    const off = subscribe((msg) => {
      const reconnected = msg.type === 'connected' && msg.reconnect
      const changed = msg.type === 'change' && msg.tables.some((t) => watched.includes(t))
      if (!reconnected && !changed) return
      clearTimeout(timer)
      timer = setTimeout(fire, 300)
    })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      off()
    }
  }, [key])
}
