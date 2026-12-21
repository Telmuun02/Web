import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded'
import ChatThread from '../../components/Chat/ChatThread'
import PageHeader from '../../components/UI/PageHeader'
import Tabs from '../../components/UI/Tabs'
import SearchInput from '../../components/UI/SearchInput'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import useChatRoom from '../../hooks/useChatRoom'
import { monthDay } from '../../utils/format'
import { t } from '../../i18n'
import './styles/Chat.css'

const quickReplies = ['Шалгаад хариу өгье', 'Засварчин өнөөдөр очно', 'Баримт имэйлээр очно', 'Баярлалаа!']

function shortTime(value) {
  if (!value) return ''
  const d = new Date(value)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : monthDay(d)
}

export default function Chat() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'groups' ? 'groups' : 'inbox'
  const room = params.get('room')

  const { data, error } = useApi('/messages', null, { fallback: null, live: ['chat_messages'] })
  const chat = useChatRoom(room)

  const [q, setQ] = useState('')
  const { data: found } = useApi(q.trim() ? '/admin/units' : null, { q: q.trim() }, { fallback: [], delay: 300, cached: false })

  const threads = data?.threads ?? []
  const groups = data?.groups ?? []
  const unreadTotal = threads.reduce((sum, t) => sum + t.unread, 0)
  const isGroup = room?.startsWith('entrance:')

  function select(next) {
    const p = {}
    if (tab === 'groups') p.tab = 'groups'
    if (next) p.room = next
    setParams(p, { replace: true })
  }

  function changeTab(key) {
    setParams(key === 'groups' ? { tab: 'groups' } : {}, { replace: true })
  }

  async function toggleHidden(m) {
    try {
      await api.patch(`/messages/item/${m.id}`, { hidden: !m.hidden })
    } catch (err) {
      window.alert(err.message)
    }
  }

  const head = chat.info?.header
  const sub = isGroup ? t('Орцны бүх оршин суугч харна · зүй бус мессежийг нууж болно') : (head?.phones ?? []).join(' · ')

  return (
    <div className="admin-chat">
      <PageHeader
        sub={t('Оршин суугчидтай шууд харилцах')}
        title={t('Чат')}
        note={<span className="admin-chat-live"><i aria-hidden="true" />{t('ШУУД · {0} уншаагүй', unreadTotal)}</span>}
      />

      <Tabs
        label={t('Чатын төрөл')}
        value={tab}
        onChange={changeTab}
        items={[
          { key: 'inbox', label: t('Оршин суугчид'), count: unreadTotal },
          { key: 'groups', label: t('Орцны группүүд') },
        ]}
      />

      {error && <p className="admin-chat-error">{error}</p>}

      <div className={room ? 'admin-chat-columns has-room' : 'admin-chat-columns'}>
        <div className="admin-chat-list">
          {tab === 'inbox' && (
            <SearchInput value={q} onChange={setQ} placeholder={t('Тоот эсвэл нэрээр хайж бичих')} />
          )}
          {tab === 'inbox' && q.trim() && found.slice(0, 8).map((u) => (
            <button
              key={u.id}
              type="button"
              className="admin-chat-item"
              onClick={() => { setQ(''); select(`soh:${u.id}`) }}
            >
              <span className="admin-chat-av" aria-hidden="true">{u.code.split('-')[0]}</span>
              <span className="admin-chat-item-text">
                <strong>{t('{0} тоот', u.code)}</strong>
                <span className="admin-chat-last">{u.name || t('Оршин суугч бүртгэлгүй')}</span>
              </span>
            </button>
          ))}
          {tab === 'inbox' && !q.trim() && threads.map((thread) => (
            <button
              key={thread.room}
              type="button"
              aria-pressed={thread.room === room}
              className={thread.room === room ? 'admin-chat-item on' : 'admin-chat-item'}
              onClick={() => select(thread.room)}
            >
              <span className="admin-chat-av" aria-hidden="true">{thread.unit.code.split('-')[0]}</span>
              <span className="admin-chat-item-text">
                <span className="admin-chat-item-top">
                  <strong>{t('{0} тоот', thread.unit.code)}</strong>
                  <small>{shortTime(thread.last?.created_at)}</small>
                </span>
                <span className={thread.unread ? 'admin-chat-last unread' : 'admin-chat-last'}>
                  {thread.last ? `${thread.last.sender.type === 'admin' ? `${t('СӨХ:')} ` : ''}${thread.last.body}` : ''}
                </span>
              </span>
              {thread.unread > 0 && <span className="admin-chat-badge">{thread.unread}</span>}
            </button>
          ))}
          {tab === 'inbox' && !q.trim() && !threads.length && data && (
            <p className="admin-chat-empty">{t('Чат алга. Дээрх хайлтаар тоот олж бичих эсвэл оршин суугч "СӨХ" чатад бичмэгц энд гарна.')}</p>
          )}

          {tab === 'groups' && groups.map((g) => (
            <button
              key={g.room}
              type="button"
              aria-pressed={g.room === room}
              className={g.room === room ? 'admin-chat-item on' : 'admin-chat-item'}
              onClick={() => select(g.room)}
            >
              <span className="admin-chat-av group" aria-hidden="true">{g.entrance.number}</span>
              <span className="admin-chat-item-text">
                <span className="admin-chat-item-top">
                  <strong>{t('{0}-р орцны групп', g.entrance.number)}</strong>
                  <small>{shortTime(g.last?.created_at)}</small>
                </span>
                <span className="admin-chat-last">
                  {g.last ? `${g.last.sender.name}: ${g.last.body}` : t('{0} айл · мессеж алга', g.homes)}
                </span>
              </span>
            </button>
          ))}
          {tab === 'groups' && (
            <p className="admin-chat-empty">
              {t('Ажилтан группт бичиж, зүй бус мессежийг нууж болно. Оршин суугчдын бие биедээ бичсэн хувийн мессеж байхгүй.')}
            </p>
          )}
        </div>

        <section className="admin-chat-room" aria-label={t('Нээлттэй чат')}>
          {!room && <p className="admin-chat-placeholder">{t('Зүүн талаас чат сонгоно уу')}</p>}
          {room && (
            <>
              <header className="admin-chat-head">
                <button type="button" className="admin-chat-back" aria-label={t('Жагсаалт руу буцах')} onClick={() => select(null)}>
                  <ArrowBackRounded sx={{ fontSize: 20 }} />
                </button>
                <span className={isGroup ? 'admin-chat-av group' : 'admin-chat-av'} aria-hidden="true">
                  {head?.kind === 'entrance' ? head.entrance : head?.unit?.split('-')[0]}
                </span>
                <span className="admin-chat-head-text">
                  <strong>{head?.title}</strong>
                  <small>{sub}</small>
                </span>
              </header>
              <ChatThread
                chat={chat}
                me={{ type: 'admin' }}
                adminSide
                placeholder={t('Хариу бичих…')}
                quick={quickReplies}
                actions={isGroup ? (m) => (
                  <button type="button" onClick={() => toggleHidden(m)}>{m.hidden ? t('Харуулах') : t('Нуух')}</button>
                ) : undefined}
              />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
