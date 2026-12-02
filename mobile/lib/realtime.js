/**
 * Realtime — сервертэй нэг WebSocket холболт (вэбийн api/realtime.js-тэй ижил), token нь ?token= (утсанд cookie алга)
 *   const off = subscribe((msg) => { ... })   // msg: { type: 'change', tables: [...] } | { type: 'connected', reconnect }
 * Эхний subscribe холболтыг нээж, сүүлийнх гарснаас 1 сек хойш хаана. Тасарвал 1с → 2с ... 30с хүлээгээд дахин холбогдоно.
 * 4001 — нэвтрэлт дууссан: дахин холбогдохгүй. 25 сек тутам 'ping'.
 * send(msg) - JSON мессеж илгээнэ (онлайн хурал). Холболт нээлттэй биш бол false
 * useTableChange(tables, onChange) - тэдгээр хүснэгт өөрчлөгдөх эсвэл дахин холбогдоход onChange (300мс-д нэг удаа)
 */
import { useEffect, useRef } from 'react'
import { BASE, getToken } from './api'

const PING_MS = 25000
const MAX_RETRY_MS = 30000
const listeners = new Set()
let socket = null
let retryMs = 1000
let retryTimer = null
let pingTimer = null
let closeTimer = null
let connections = 0

async function connect() {
  const token = await getToken()
  if (!token || !listeners.size) return
  socket = new WebSocket(`${BASE.replace(/^http/, 'ws')}/realtime?token=${encodeURIComponent(token)}`)
  socket.onopen = () => {
    retryMs = 1000
    connections += 1
    listeners.forEach((fn) => fn({ type: 'connected', reconnect: connections > 1 }))
    pingTimer = setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('ping'), PING_MS)
  }
  socket.onmessage = (event) => {
    if (event.data === 'pong') return
    try {
      const msg = JSON.parse(event.data)
      listeners.forEach((fn) => fn(msg))
    } catch {}
  }
  socket.onclose = (event) => {
    clearInterval(pingTimer)
    socket = null
    if (event.code === 4001 || !listeners.size) return
    retryTimer = setTimeout(() => {
      retryTimer = null
      connect()
    }, retryMs)
    retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
  }
}

function disconnect() {
  clearTimeout(retryTimer)
  retryTimer = null
  clearInterval(pingTimer)
  if (socket) {
    socket.onclose = null
    socket.close()
    socket = null
  }
}

export function subscribe(fn) {
  listeners.add(fn)
  clearTimeout(closeTimer)
  if (!socket && !retryTimer) connect()
  return () => {
    listeners.delete(fn)
    if (listeners.size) return
    closeTimer = setTimeout(() => !listeners.size && disconnect(), 1000)
  }
}

export function send(msg) {
  if (socket?.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(msg))
  return true
}

export function useTableChange(tables, onChange) {
  const ref = useRef(onChange)
  ref.current = onChange
  const key = (tables || []).join(',')

  useEffect(() => {
    if (!key) return
    const watched = key.split(',')
    let timer = null
    const off = subscribe((msg) => {
      const changed = msg.type === 'change' && msg.tables.some((t) => watched.includes(t))
      if (!changed && !(msg.type === 'connected' && msg.reconnect)) return
      clearTimeout(timer)
      timer = setTimeout(() => ref.current(), 300)
    })
    return () => {
      clearTimeout(timer)
      off()
    }
  }, [key])
}
