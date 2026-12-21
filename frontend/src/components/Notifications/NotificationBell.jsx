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
import { t } from '../../i18n'
import './NotificationBell.css'

const requestStatus = { assigned: t('засварчин томилогдлоо'), in_progress: t('ажил эхэллээ'), resolved: t('шийдэгдлээ'), rejected: t('татгалзлаа') }

const texts = {
  announcement: (n) => t('Шинэ зарлал: {0}', n.title),
  poll: (n) => t('Санал хураалт эхэллээ: {0}', n.title),
  meeting: (n) => t('Хурал: {0}', n.title),
  request: (n) => t('«{0}» хүсэлт {1}', n.title, requestStatus[n.detail] ?? n.detail),
  invoice: (n) => t('{0}-р сарын нэхэмжлэл гарлаа · {1}', monthOf(n.title), money(n.detail)),
  new_request: (n) => t('Шинэ хүсэлт · {0}: {1}', n.detail ?? '—', n.title),
  payment: (n) => t('{0} тоот {1} төллөө', n.title, money(n.detail)),
  signup: (n) => t('Шинэ бүртгэл {0} — тоотод холбоно уу', n.title),
  comment: (n) => t('«{0}» зарлалд сэтгэгдэл: {1}', n.title, n.detail),
  poll_comment: (n) => t('«{0}» санал хураалтад сэтгэгдэл: {1}', n.title, n.detail),
}

function ago(at) {
  const min = Math.floor((Date.now() - new Date(at)) / 60000)
  if (min < 1) return t('Дөнгөж сая')
  if (min < 60) return t('{0} мин өмнө', min)
  if (min < 1440) return t('{0} цагийн өмнө', Math.floor(min / 60))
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
      <button type="button" className={className} onClick={toggle} aria-expanded={open} aria-label={t('Мэдэгдэл, {0} уншаагүй', unread)}>
        {children}
        {unread > 0 && <span className={countClassName} aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className={`notif-panel${up ? ' up' : ''}`} role="dialog" aria-label={t('Мэдэгдэл')}>
          <h2 className="notif-title">{t('Мэдэгдэл')}</h2>
          <ul className="notif-list" onScroll={loadMore}>
            {data?.items.map((n) => (
              <li key={n.key}>
                <Link to={n.link} className={`notif-item${since && n.at > since ? ' unread' : ''}`} onClick={() => setOpen(false)}>
                  <span className="notif-text">{texts[n.kind]?.(n) ?? n.title}</span>
                  <span className="notif-time">{ago(n.at)}</span>
                </Link>
              </li>
            ))}
            {data?.items.length === 0 && <li className="notif-empty">{t('Мэдэгдэл алга')}</li>}
            {data?.has_more && <li className="notif-empty">{t('Ачааллаж байна…')}</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
