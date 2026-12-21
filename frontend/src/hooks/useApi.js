/**
 * GET хүсэлт илгээж { data, loading, error, reload } буцаана. live: [хүснэгтүүд] өгвөл тэдгээр өөрчлөгдөхөд дахин татна.
 * Ашигладаг газрууд:
 * components/Comments/Comments
 * components/Meeting/HostStart
 * components/Meeting/RecordingList
 * components/Notifications/NotificationBell
 * components/admin/LiveBar
 * hooks/useChatRoom
 * pages/admin/Announcements
 * pages/admin/Chat
 * pages/admin/Dashboard
 * pages/admin/Invoices
 * pages/admin/Polls
 * pages/admin/Profile
 * pages/admin/Recording
 * pages/admin/Reports
 * pages/admin/Requests
 * pages/admin/Settings
 * pages/admin/Units
 * pages/resident/Cameras
 * pages/resident/Chat
 * pages/resident/Home
 * pages/resident/Meeting
 * pages/resident/News
 * pages/resident/Pay
 * pages/resident/Profile
 * pages/resident/Requests
 * pages/resident/Transparency
 * pages/super/Admins
 * pages/super/Audit
 * pages/super/Dashboard
 * pages/super/Logs
 */

import { useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { subscribe } from '../api/realtime'
import { armFlash } from '../utils/liveFlash'

function useTableChange(tables, onChange, { background } = {}) {
  const callback = useRef(onChange)
  useEffect(() => {
    callback.current = onChange
  })
  const key = (tables ?? []).join(',')

  useEffect(() => {
    if (!key) return
    let timer

    function fire() {
      if (document.hidden && !background) document.addEventListener('visibilitychange', fire, { once: true })
      else callback.current()
    }

    // энэ хэсэгт realtime.js ийг ашиглаж байна,
    // off оор listener үүсгэж
    const off = subscribe((msg) => {
      const changed = msg.type === 'change' && msg.tables.some((t) => key.split(',').includes(t))
      if (!changed && !msg.reconnect) return
      clearTimeout(timer)
      timer = setTimeout(fire, 300)
    })

    return () => {
      off()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', fire)
    }
  }, [key, background])
}

const cache = new Map()
export const clearCache = () => cache.clear()

export default function useApi(url, params, { fallback, delay = 0, live, background, cached = true } = {}) {
  const key = JSON.stringify([url, params])
  const [state, setState] = useState({ data: fallback, key: null, error: '' })
  const [version, setVersion] = useState(0)
  const fromLive = useRef(false)

  useEffect(() => {
    if (!url) return
    let alive = true

    async function load() {
      try {
        const data = await api.get(url, { params })
        if (!alive) return
        if (cached) cache.set(key, data)
        if (fromLive.current) armFlash()
        fromLive.current = false
        setState({ data, key, error: '' })
      } catch (err) {
        if (alive) setState((s) => ({ data: cache.get(key) ?? s.data, key, error: err.message }))
      }
    }

    const timer = setTimeout(load, delay)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [key, version])

  const reload = () => setVersion((v) => v + 1)

  // энэ үед live: [хүснэгтүүд] өгвөл тэдгээр өөрчлөгдөхөд дахин татна.
  useTableChange(url ? live : null, () => {
    fromLive.current = true
    reload()
  }, { background })

  const ready = state.key === key
  return {
    data: ready ? state.data : cache.get(key) ?? state.data,
    error: state.error,
    loading: Boolean(url) && !ready && !cache.has(key),
    reload,
  }
}
