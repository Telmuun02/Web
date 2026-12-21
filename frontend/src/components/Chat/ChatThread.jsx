/**
 * Мессежийн жагсаалт ба бичих хэсэг.
 * Ашигладаг газрууд:
 * components/Meeting/MeetingChat
 * pages/admin/Chat
 * pages/resident/Chat
 */

import { useState } from 'react'
import SendRounded from '@mui/icons-material/SendRounded'
import { monthDay } from '../../utils/format'
import { t, ts } from '../../i18n'
import './ChatThread.css'

function timeOf(value) {
  const d = new Date(value)
  const hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? hm : `${monthDay(d)} ${hm}`
}

export default function ChatThread({ chat, me, placeholder, banner, quick, actions, adminSide = false }) {
  const [sendError, setSendError] = useState('')
  const isMine = (m) => (adminSide ? m.sender.type === 'admin' : m.sender.type === me.type && m.sender.id === me.id)

  async function send(text, onFail) {
    setSendError('')
    try {
      await chat.send(text)
    } catch (err) {
      onFail?.()
      setSendError(err.message)
    }
  }

  function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const text = new FormData(form).get('text').trim()
    if (!text) return
    form.reset()
    send(text, () => { form.elements.text.value = text })
  }

  const list = chat.messages.slice().reverse()

  return (
    <div className="chat-thread">
      {banner}

      <div className="chat-thread-list" aria-live="polite">
        {list.map((m, i) => {
          const mine = isMine(m)
          const older = list[i + 1]
          const showName = !mine && (!older || older.sender.type !== m.sender.type || older.sender.id !== m.sender.id)
          return (
            <div key={m.id} className={mine ? 'chat-row mine' : 'chat-row'}>
              {!mine && (
                <span className={m.sender.type === 'admin' ? 'chat-av admin' : 'chat-av'} aria-hidden="true">
                  {showName ? m.sender.name?.[0]?.toUpperCase() : ''}
                </span>
              )}
              <div className="chat-col">
                {showName && <span className="chat-who">{ts(m.sender.name)}{m.sender.sub && ` · ${ts(m.sender.sub)}`}</span>}
                <span className={m.hidden ? 'chat-bubble hidden' : 'chat-bubble'}>{m.hidden ? ts(m.body) : m.body}</span>
                <span className="chat-meta">
                  {timeOf(m.created_at)}
                  {m.hidden && ` ${t('· нуусан')}`}
                  {actions?.(m)}
                </span>
              </div>
            </div>
          )
        })}

        {chat.hasOlder && (
          <button type="button" className="chat-older" onClick={chat.loadOlder}>{t('Өмнөх мессежүүд')}</button>
        )}
        {!chat.loading && !chat.messages.length && !chat.error && (
          <p className="chat-empty">{t('Мессеж алга. Эхнийхийг нь бичээрэй.')}</p>
        )}
        {chat.error && <p className="chat-empty">{chat.error}</p>}
      </div>

      {sendError && <p className="chat-error" role="alert">{sendError}</p>}

      {quick?.length > 0 && (
        <div className="chat-quick">
          {quick.map((q) => (
            <button key={q} type="button" onClick={() => send(q)}>{q}</button>
          ))}
        </div>
      )}

      <form className="chat-compose" onSubmit={submit}>
        <label className="chat-compose-field">
          <span className="visually-hidden">{t('Мессеж бичих')}</span>
          <input name="text" placeholder={placeholder} autoComplete="off" maxLength={1000} />
        </label>
        <button type="submit" className="chat-send" aria-label={t('Илгээх')}>
          <SendRounded sx={{ fontSize: 18 }} />
          <span>{t('Илгээх')}</span>
        </button>
      </form>
    </div>
  )
}
