/**
 * Мэдэгдлийн хонх.
 * Ашигладаг газрууд:
 * components/admin/Layout
 * components/resident/ResidentHeader
 */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import { pop } from '../../utils/sound'
import { money, monthDay, monthOf } from '../../utils/format'
import './NotificationBell.css'

const requestStatus = { assigned: 'засварчин томилогдлоо', in_progress: 'ажил эхэллээ', resolved: 'шийдэгдлээ', rejected: 'татгалзлаа' }

const texts = {
  announcement: (n) => `Шинэ зарлал: ${n.title}`,
  poll: (n) => `Санал хураалт эхэллээ: ${n.title}`,
  meeting: (n) => `Хурал: ${n.title}`,
  request: (n) => `«${n.title}» хүсэлт ${requestStatus[n.detail] ?? n.detail}`,
  invoice: (n) => `${monthOf(n.title)}-р сарын нэхэмжлэл гарлаа · ${money(n.detail)}`,
  new_request: (n) => `Шинэ хүсэлт · ${n.detail ?? '—'}: ${n.title}`,
  payment: (n) => `${n.title} тоот ${money(n.detail)} төллөө`,
  signup: (n) => `Шинэ бүртгэл ${n.title} — тоотод холбоно уу`,
  comment: (n) => `«${n.title}» зарлалд сэтгэгдэл: ${n.detail}`,
  poll_comment: (n) => `«${n.title}» санал хураалтад сэтгэгдэл: ${n.detail}`,
}

function ago(at) {
  const min = Math.floor((Date.now() - new Date(at)) / 60000)
  if (min < 1) return 'Дөнгөж сая'
  if (min < 60) return `${min} мин өмнө`
  if (min < 1440) return `${Math.floor(min / 60)} цагийн өмнө`
  return monthDay(at)
}

export default function NotificationBell({ url, live, className, countClassName, up = false, children }) {
  const [limit, setLimit] = useState(20)
  const [open, setOpen] = useState(false)
  const [since, setSince] = useState(null)
  const box = useRef(null)
  const { data, reload } = useApi(url, { limit }, { fallback: null, live, background: true })
  const last = useRef(null)
  const unread = data?.unread ?? 0

  useEffect(() => {
    const prev = last.current
    last.current = data
    if (!prev || data.unread <= prev.unread) return
    const old = new Set(prev.items.map((n) => n.key + n.at))
    if (data.items.some((n) => n.kind !== 'payment' && !old.has(n.key + n.at))) pop()
  }, [data])

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) setOpen(false)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', close)
    }
  }, [open])

  async function toggle() {
    if (open) return setOpen(false)
    setSince(data?.seen_at ?? null)
    setOpen(true)
    if (unread > 0) {
      await api.post(`${url}/seen`)
      reload()
    }
  }

  function loadMore(e) {
    const el = e.currentTarget
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 60
    if (atBottom && data?.has_more && data.items.length >= limit) setLimit(limit + 20)
  }

  return (
    <div className="notif" ref={box}>
      <button type="button" className={className} onClick={toggle} aria-expanded={open} aria-label={`Мэдэгдэл, ${unread} уншаагүй`}>
        {children}
        {unread > 0 && <span className={countClassName} aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className={`notif-panel${up ? ' up' : ''}`} role="dialog" aria-label="Мэдэгдэл">
          <h2 className="notif-title">Мэдэгдэл</h2>
          <ul className="notif-list" onScroll={loadMore}>
            {data?.items.map((n) => (
              <li key={n.key}>
                <Link to={n.link} className={`notif-item${since && n.at > since ? ' unread' : ''}`} onClick={() => setOpen(false)}>
                  <span className="notif-text">{texts[n.kind]?.(n) ?? n.title}</span>
                  <span className="notif-time">{ago(n.at)}</span>
                </Link>
              </li>
            ))}
            {data?.items.length === 0 && <li className="notif-empty">Мэдэгдэл алга</li>}
            {data?.has_more && <li className="notif-empty">Ачааллаж байна…</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
