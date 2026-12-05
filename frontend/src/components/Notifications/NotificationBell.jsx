/**
 * Мэдэгдлийн хонх — оршин суугчийн дээд цэс ба admin sidebar хоёуланд.
 * Хонх дээр уншаагүйн тоо. Дарахад жагсаалт нээгдэж бүгд уншсан болно (POST {url}/seen);
 * өмнө нь нээснээс хойшхи мэдэгдэл тод, цэгтэй харагдана. Доош гүйлгэхэд 20-оор цааш ачаална (дуусахгүй жагсаалт).
 * Гадна дарах эсвэл Esc — хаагдана. live хүснэгтүүд өөрчлөгдөхөд тоо шууд шинэчлэгдэнэ.
 *   url — '/resident/notifications' | '/admin/notifications'
 *   className, countClassName — товч ба тооны класс (тухайн цэсний загвараар), side — admin sidebar-ийн хажууд нээгдэнэ
 * GET {url}?limit= → { items, unread, has_more, seen_at }
 */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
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
}

function ago(at) {
  const min = Math.floor((Date.now() - new Date(at)) / 60000)
  if (min < 1) return 'Дөнгөж сая'
  if (min < 60) return `${min} мин өмнө`
  if (min < 1440) return `${Math.floor(min / 60)} цагийн өмнө`
  return monthDay(at)
}

export default function NotificationBell({ url, live, className, countClassName, side = false, children }) {
  const [limit, setLimit] = useState(20)
  const [open, setOpen] = useState(false)
  const [since, setSince] = useState(null)
  const box = useRef(null)
  const { data, reload } = useApi(url, { limit }, { fallback: null, live })
  const unread = data?.unread ?? 0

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
        <div className={`notif-panel${side ? ' side' : ''}`} role="dialog" aria-label="Мэдэгдэл">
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
